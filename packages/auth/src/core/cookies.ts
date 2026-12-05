// Cookie names and serialisation. `__Host-` cookies are host-only, Secure, Path=/ and cannot be set
// by a sibling *.vercel.app site. In local development over http the prefix is dropped, because
// browsers reject __Host- without Secure.
import type { AuthLang } from './types.js';

export interface AuthCookieNames {
  access: string;
  refresh: string;
  transaction: string;
}

export interface CookieOptions {
  secure?: boolean;
  maxAge?: number;
  sameSite?: 'Lax' | 'Strict' | 'None';
  path?: string;
}

export function cookieNames(secure = true): AuthCookieNames {
  const prefix = secure ? '__Host-' : '';
  return { access: `${prefix}wds-at`, refresh: `${prefix}wds-rt`, transaction: `${prefix}wds-tx` };
}

/**
 * One transaction cookie per login attempt, named after the start of its `state`. Two tabs that sign in at the
 * same time each keep their own verifier and nonce instead of overwriting one shared cookie. `state` is
 * base64url, so the suffix is a valid cookie-name token.
 */
export function transactionCookieName(base: string, state: string | null | undefined): string | null {
  if (!state || !/^[A-Za-z0-9_-]{16,}$/.test(state)) return null;
  return `${base}-${state.slice(0, 16)}`;
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const secure = options.secure !== false;
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${options.path ?? '/'}`, `Max-Age=${Math.max(0, Math.floor(options.maxAge ?? 0))}`, `SameSite=${options.sameSite ?? 'Lax'}`];
  if (secure) parts.push('Secure');
  if (options.maxAge === 0) parts.push('HttpOnly');
  else parts.push('HttpOnly');
  return parts.join('; ');
}

export function clearCookie(name: string, options: CookieOptions = {}): string {
  return serializeCookie(name, '', { ...options, maxAge: 0 });
}

export function parseCookies(header: string | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    try {
      result[name] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      result[name] = part.slice(index + 1).trim();
    }
  }
  return result;
}

export function appendSetCookie(headers: Headers, cookie: string): void {
  headers.append('Set-Cookie', cookie);
}

export const AUTH_LANGUAGE_COOKIE = 'wds-auth-lang';

export function parseLang(value: string | null | undefined): AuthLang {
  return value === 'en' ? 'en' : 'th';
}
