export const ACCESS_COOKIE_NAME = 'egp_access_token';
export const REFRESH_COOKIE_NAME = 'egp_refresh_token';
export const REMEMBER_COOKIE_NAME = 'egp_remember_me';

// 30 days in seconds for Remember Me
export const REMEMBER_ME_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface JwtClaims {
  sub: string;
  unique_name: string;
  name: string;
  sid: string;
  sec_stamp: string;
  portal: number;
  client_id?: number | null;
  sys_admin: boolean;
  tenant_admin: boolean;
  iat: number;
  exp: number;
}

function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getSecret(): string | null {
  const secret = process.env.API_AUTH_SECRET || process.env.ADMIN_SESSION_SECRET;
  return secret && secret.trim() !== '' ? secret.trim() : null;
}

export function decodeJwtPayload(token: string | undefined | null): JwtClaims | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const json = new TextDecoder().decode(fromBase64Url(parts[1]));
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}

export async function verifyAccessToken(
  token: string | undefined | null,
  clockSkewSeconds = 60
): Promise<JwtClaims | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const secret = getSecret();
  if (!secret) {
    // If secret is not configured in Edge/Next, fall back to structural decode and let .NET validate
    const decoded = decodeJwtPayload(token);
    if (!decoded || !decoded.exp) return null;
    const now = Math.floor(Date.now() / 1000);
    return decoded.exp + clockSkewSeconds >= now ? decoded : null;
  }

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signingInput = `${parts[0]}.${parts[1]}`;
    const signatureBytes = fromBase64Url(parts[2]);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes as unknown as BufferSource,
      encoder.encode(signingInput)
    );
    if (!valid) return null;

    const claims = decodeJwtPayload(token);
    if (!claims || !claims.exp || !claims.sub || !claims.sid) return null;

    const nowUnix = Math.floor(Date.now() / 1000);
    if (nowUnix > claims.exp + clockSkewSeconds) {
      return null;
    }

    return claims;
  } catch {
    return null;
  }
}

export function isTokenExpiringSoon(token: string | undefined | null, bufferSeconds = 120): boolean {
  const claims = decodeJwtPayload(token);
  if (!claims || !claims.exp) return true;
  const nowUnix = Math.floor(Date.now() / 1000);
  return claims.exp - nowUnix <= bufferSeconds;
}
