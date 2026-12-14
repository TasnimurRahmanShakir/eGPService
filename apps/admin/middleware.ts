import { NextRequest, NextResponse } from 'next/server';
import { getBaseUrl, type RefreshResponse } from '@egp/api-client';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REMEMBER_COOKIE_NAME,
  REMEMBER_ME_MAX_AGE_SECONDS,
  isTokenExpiringSoon,
  verifyAccessToken,
} from '@/lib/auth-crypto';

const PUBLIC_PATHS = ['/login'];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (request.nextUrl.searchParams.get('reason') === 'session_expired') {
      const res = NextResponse.next();
      res.cookies.delete(ACCESS_COOKIE_NAME);
      res.cookies.delete(REFRESH_COOKIE_NAME);
      res.cookies.delete(REMEMBER_COOKIE_NAME);
      return res;
    }
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const rememberMe = request.cookies.get(REMEMBER_COOKIE_NAME)?.value === '1';

  const validClaims = accessToken ? await verifyAccessToken(accessToken) : null;

  if (validClaims && !isTokenExpiringSoon(accessToken, 120)) {
    return NextResponse.next();
  }

  if (refreshToken) {
    try {
      const forwardedHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const xff = request.headers.get('x-forwarded-for');
      const xRealIp = request.headers.get('x-real-ip');
      const ua = request.headers.get('user-agent');
      if (xff) forwardedHeaders['X-Forwarded-For'] = xff;
      if (xRealIp) forwardedHeaders['X-Real-IP'] = xRealIp;
      if (ua) forwardedHeaders['X-Client-User-Agent'] = ua;

      const refreshRes = await fetch(`${getBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: forwardedHeaders,
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });

      if (refreshRes.ok) {
        const data = (await refreshRes.json()) as RefreshResponse;
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-refreshed-access-token', data.accessToken);

        const response = NextResponse.next({
          request: {
            headers: requestHeaders,
          },
        });

        const cookieOpts = {
          path: '/',
          httpOnly: true,
          sameSite: 'lax' as const,
          secure: process.env.NODE_ENV === 'production',
          ...(data.rememberMe ?? rememberMe ? { maxAge: REMEMBER_ME_MAX_AGE_SECONDS } : {}),
        };

        response.cookies.set(ACCESS_COOKIE_NAME, data.accessToken, cookieOpts);
        response.cookies.set(REFRESH_COOKIE_NAME, data.refreshToken, cookieOpts);
        return response;
      }
    } catch {
      // Fall through to validClaims check or login redirect
    }
  }

  // If access token is still valid (e.g. within 2 min buffer and backend unreachable), let RSC try
  if (validClaims) {
    return NextResponse.next();
  }

  const loginUrl = new URL('/login', request.url);
  if (pathname !== '/') {
    loginUrl.searchParams.set('redirect', `${pathname}${search}`);
  }
  if (refreshToken) {
    loginUrl.searchParams.set('reason', 'session_expired');
  }

  const redirectRes = NextResponse.redirect(loginUrl);
  redirectRes.cookies.delete(ACCESS_COOKIE_NAME);
  redirectRes.cookies.delete(REFRESH_COOKIE_NAME);
  redirectRes.cookies.delete(REMEMBER_COOKIE_NAME);
  return redirectRes;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|webmanifest)$).*)'],
};
