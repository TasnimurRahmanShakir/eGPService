import { cookies, headers } from 'next/headers';
import { createApiClient, getBaseUrl, type RefreshResponse } from '@egp/api-client';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REMEMBER_COOKIE_NAME,
  REMEMBER_ME_MAX_AGE_SECONDS,
  isTokenExpiringSoon,
  verifyAccessToken,
} from './auth-crypto';

export async function getForwardedClientHeaders(): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  try {
    const h = await headers();
    const xff = h.get('x-forwarded-for');
    const xRealIp = h.get('x-real-ip');
    const ua = h.get('user-agent');
    const secChUa = h.get('sec-ch-ua');
    if (xff) result['X-Forwarded-For'] = xff;
    if (xRealIp) result['X-Real-IP'] = xRealIp;
    if (ua) result['X-Client-User-Agent'] = ua;
    if (secChUa) result['X-Client-Sec-Ch-Ua'] = secChUa;
  } catch {
    // headers() unavailable outside request scope
  }
  return result;
}

export function buildCookieOptions(rememberMe: boolean) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    ...(rememberMe ? { maxAge: REMEMBER_ME_MAX_AGE_SECONDS } : {}),
  };
}

async function tryRefreshTokens(
  refreshToken: string,
  forwardedHeaders: Record<string, string>
): Promise<RefreshResponse | null> {
  try {
    const res = await fetch(`${getBaseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...forwardedHeaders,
      },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    if (!res.ok) return null;
    return (await res.json()) as RefreshResponse;
  } catch {
    return null;
  }
}

/**
 * Returns an authorized ApiClient bound strictly to the logged-in user's real session.
 * Automatically refreshes expiring access tokens using the refresh token so users are never
 * logged out mid-work while their refresh token remains valid.
 */
export async function getAuthorizedApiClient() {
  const forwardedHeaders = await getForwardedClientHeaders();
  let accessToken: string | undefined;
  let refreshToken: string | undefined;
  let rememberMe = false;

  try {
    const h = await headers();
    const refreshedFromMiddleware = h.get('x-refreshed-access-token');
    if (refreshedFromMiddleware) {
      accessToken = refreshedFromMiddleware;
    }
  } catch {
    // ignore
  }

  try {
    const cookieStore = await cookies();
    if (!accessToken) {
      accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
    }
    refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
    rememberMe = cookieStore.get(REMEMBER_COOKIE_NAME)?.value === '1';

    const isValid = accessToken ? await verifyAccessToken(accessToken) : null;
    if ((!isValid || isTokenExpiringSoon(accessToken, 120)) && refreshToken) {
      const refreshed = await tryRefreshTokens(refreshToken, forwardedHeaders);
      if (refreshed) {
        accessToken = refreshed.accessToken;
        try {
          const opts = buildCookieOptions(refreshed.rememberMe ?? rememberMe);
          cookieStore.set(ACCESS_COOKIE_NAME, refreshed.accessToken, opts);
          cookieStore.set(REFRESH_COOKIE_NAME, refreshed.refreshToken, opts);
        } catch {
          // Expected in React Server Components where cookie mutation is disallowed;
          // middleware.ts already persists refreshed cookies for page navigations.
        }
      }
    }
  } catch {
    // Outside request context
  }

  return createApiClient(undefined, {
    ...forwardedHeaders,
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  });
}
