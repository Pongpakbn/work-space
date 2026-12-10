// Map Supabase/provider failures to stable message keys. Raw provider text is never shown to a user,
// and an unknown failure falls back to the generic key (no internals, no env names).
import type { AuthFormErrorKey, AuthLang } from './types.js';

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'offline'
  | 'network'
  | 'unavailable'
  | 'invalid_link'
  | 'access_denied'
  | 'generic';

const byCode: Record<AuthErrorCode, AuthFormErrorKey> = {
  invalid_credentials: 'auth.error.signIn.invalid',
  email_not_confirmed: 'auth.error.signIn.invalid',
  rate_limited: 'auth.error.rateLimited',
  offline: 'auth.error.offline',
  network: 'auth.error.network',
  unavailable: 'auth.error.unavailable',
  invalid_link: 'auth.error.generic',
  access_denied: 'auth.error.signIn.invalid',
  generic: 'auth.error.generic',
};

/** Recognise common provider messages. Codes are preferred when the SDK supplies one. */
export function classifyAuthError(input: unknown): AuthErrorCode {
  const message = typeof input === 'string' ? input : input instanceof Error ? input.message : '';
  const code = typeof input === 'object' && input !== null && 'code' in input ? String((input as { code?: unknown }).code ?? '') : '';
  const text = `${code} ${message}`.toLowerCase().trim();
  const tokens = text.split(/\s+/).filter(Boolean);
  if (text.includes('invalid login credentials') || text.includes('invalid_credentials')) return 'invalid_credentials';
  if (text.includes('email not confirmed') || text.includes('email_not_confirmed')) return 'email_not_confirmed';
  if (text.includes('rate limit') || text.includes('rate_limited') || text.includes('too many') || text.includes('over_email_send_rate_limit')) return 'rate_limited';
  if (tokens.includes('offline')) return 'offline';
  if (tokens.includes('network') || text.includes('failed to fetch') || text.includes('networkerror') || text.includes('network request failed')) return 'network';
  if (tokens.includes('unavailable') || text.includes('service unavailable')) return 'unavailable';
  if (text.includes('access_denied') || text.includes('access denied')) return 'access_denied';
  if (text.includes('otp_expired') || text.includes('token has expired') || text.includes('invalid token')) return 'invalid_link';
  return 'generic';
}

export function mapAuthError(input: unknown, _lang: AuthLang = 'th'): AuthFormErrorKey {
  return byCode[classifyAuthError(input)];
}

export function authErrorTitleKey(error: AuthFormErrorKey): `${AuthFormErrorKey}.title` {
  return `${error}.title`;
}

export function authErrorBodyKey(error: AuthFormErrorKey): `${AuthFormErrorKey}.body` {
  return `${error}.body`;
}

export class AuthConfigError extends Error {
  readonly issues: readonly string[];
  constructor(issues: readonly string[]) {
    super(`Workspace auth configuration is invalid: ${issues.join('; ')}`);
    this.name = 'AuthConfigError';
    this.issues = issues;
  }
}
