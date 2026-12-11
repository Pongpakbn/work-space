// Hub-only server helpers. These talk to Supabase Auth over REST so the hub has no SDK dependency and
// every call is visible and testable. The service role key is used in exactly one place: the username
// lookup. No function in this module is imported by a client entry.
import type { HubAuthConfig } from '../config/index.js';
import type { AuthUser } from '../core/types.js';

export interface HubTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  user: AuthUser;
}

export type HubAuthErrorCode = 'invalid_credentials' | 'email_not_confirmed' | 'rate_limited' | 'network' | 'unavailable' | 'username_taken' | 'generic';

export class HubAuthError extends Error {
  readonly code: HubAuthErrorCode;
  constructor(code: HubAuthErrorCode) {
    super(`Hub auth failed: ${code}`);
    this.name = 'HubAuthError';
    this.code = code;
  }
}

interface HubDeps {
  fetch?: typeof fetch;
}

function headers(config: HubAuthConfig, extra: Record<string, string> = {}): Headers {
  const result = new Headers({ apikey: config.publishableKey, 'content-type': 'application/json', accept: 'application/json' });
  for (const [key, value] of Object.entries(extra)) result.set(key, value);
  return result;
}

function classifyStatus(status: number, body: unknown): HubAuthErrorCode {
  const text = JSON.stringify(body ?? '').toLowerCase();
  if (text.includes('email not confirmed')) return 'email_not_confirmed';
  if (text.includes('invalid login credentials') || text.includes('invalid_grant')) return 'invalid_credentials';
  if (status === 429 || text.includes('rate limit')) return 'rate_limited';
  if ((text.includes('duplicate key') || text.includes('already exists')) && text.includes('username')) return 'username_taken';
  return 'generic';
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function usernameToEmail(config: HubAuthConfig, username: string, fetchImpl: typeof fetch): Promise<string | null> {
  if (!config.serviceRoleKey) return null;
  try {
    const response = await fetchImpl(`${config.issuerUrl.replace(/\/$/, '')}/rest/v1/rpc/login_email_for_username`, {
      method: 'POST',
      headers: headers(config, { apikey: config.serviceRoleKey, authorization: `Bearer ${config.serviceRoleKey}` }),
      body: JSON.stringify({ p_username: username }),
    });
    if (!response.ok) return null;
    const body = await response.json();
    if (typeof body === 'string') return body;
    if (Array.isArray(body) && typeof body[0] === 'string') return body[0];
    if (body && typeof body === 'object' && 'email' in body && typeof (body as { email?: unknown }).email === 'string') return (body as { email: string }).email;
    return null;
  } catch {
    return null;
  }
}

function toUser(body: unknown): AuthUser | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as { id?: unknown; email?: unknown; user_metadata?: Record<string, unknown> };
  if (typeof record.id !== 'string') return null;
  const metadata = record.user_metadata ?? {};
  return {
    id: record.id,
    email: typeof record.email === 'string' ? record.email : undefined,
    username: typeof metadata.username === 'string' ? metadata.username : undefined,
    displayName: typeof metadata.display_name === 'string' ? metadata.display_name : undefined,
    avatar: typeof metadata.avatar === 'string' ? metadata.avatar : undefined,
  };
}

/**
 * Sign in with a username or an email. An unknown username still performs a sign-in with an unusable
 * address, so the caller shows one message for both cases and does not reveal whether an account exists.
 */
export async function signInWithUsername(input: {
  identifier: string;
  password: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<HubTokens> {
  const fetchImpl = input.fetch ?? fetch;
  const identifier = input.identifier.trim();
  const email = identifier.includes('@') ? identifier.toLowerCase() : (await usernameToEmail(input.config, identifier.toLowerCase(), fetchImpl)) ?? `${identifier.toLowerCase()}@invalid.workspace`;
  let response: Response;
  try {
    response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: headers(input.config),
      body: JSON.stringify({ email, password: input.password }),
    });
  } catch {
    throw new HubAuthError('network');
  }
  const body = await parseJson(response);
  if (!response.ok) throw new HubAuthError(classifyStatus(response.status, body));
  const record = body as { access_token?: string; refresh_token?: string; expires_in?: number; user?: unknown };
  const user = toUser(record.user);
  if (!record.access_token || !user) throw new HubAuthError('generic');
  return { accessToken: record.access_token, refreshToken: record.refresh_token, expiresIn: record.expires_in ?? 600, user };
}

export async function registerAccount(input: {
  username: string;
  displayName: string;
  email: string;
  password: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<{ needsConfirmation: boolean; tokens?: HubTokens }> {
  const fetchImpl = input.fetch ?? fetch;
  let response: Response;
  try {
    response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/signup`, {
      method: 'POST',
      headers: headers(input.config),
      body: JSON.stringify({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        data: { username: input.username.trim().toLowerCase(), display_name: input.displayName.trim() },
      }),
    });
  } catch {
    throw new HubAuthError('network');
  }
  const body = await parseJson(response);
  if (!response.ok) {
    const text = JSON.stringify(body ?? '').toLowerCase();
    // Neutral response for an already-registered email avoids account enumeration and matches check-email copy.
    if (text.includes('user already registered') || text.includes('already been registered')) {
      return { needsConfirmation: true };
    }
    throw new HubAuthError(classifyStatus(response.status, body));
  }
  const record = body as { access_token?: string; refresh_token?: string; expires_in?: number; user?: unknown };
  const user = toUser(record.user);
  if (record.access_token && user) {
    return { needsConfirmation: false, tokens: { accessToken: record.access_token, refreshToken: record.refresh_token, expiresIn: record.expires_in ?? 600, user } };
  }
  return { needsConfirmation: true };
}

/** Always resolves: the screen says "if this account exists, an email was sent". */
export async function requestPasswordReset(input: { email: string; config: HubAuthConfig; redirectTo?: string; fetch?: typeof fetch }): Promise<void> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/recover`, {
      method: 'POST',
      headers: headers(input.config),
      body: JSON.stringify({ email: input.email.trim().toLowerCase(), redirect_to: input.redirectTo ?? `${input.config.siteUrl}/auth/callback?type=recovery` }),
    });
  } catch {
    // Deliberately swallowed: the same neutral message is shown either way.
  }
}

export async function updatePassword(input: { accessToken: string; password: string; config: HubAuthConfig; fetch?: typeof fetch }): Promise<boolean> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/user`, {
      method: 'PUT',
      headers: headers(input.config, { authorization: `Bearer ${input.accessToken}` }),
      body: JSON.stringify({ password: input.password }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** `avatar`: a cat id to set, `null` to go back to initials, omitted to leave it unchanged. */
export async function updateDisplayName(input: { accessToken: string; displayName: string; avatar?: string | null; config: HubAuthConfig; fetch?: typeof fetch }): Promise<boolean> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/user`, {
      method: 'PUT',
      headers: headers(input.config, { authorization: `Bearer ${input.accessToken}` }),
      body: JSON.stringify({ data: { display_name: input.displayName.trim(), ...(input.avatar === undefined ? {} : { avatar: input.avatar }) } }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Change the password after proving the current one. The proof is a fresh password sign-in whose session
 * is closed again straight away (scope=local), so it leaves no stray session behind.
 */
export async function changePassword(input: {
  accessToken: string;
  email: string;
  currentPassword: string;
  newPassword: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<'ok' | 'wrong_current' | 'failed'> {
  const fetchImpl = input.fetch ?? fetch;
  const base = input.config.issuerUrl.replace(/\/$/, '');
  let verification: HubTokens;
  try {
    verification = await signInWithUsername({ identifier: input.email, password: input.currentPassword, config: input.config, fetch: fetchImpl });
  } catch (error) {
    if (error instanceof HubAuthError && error.code === 'invalid_credentials') return 'wrong_current';
    return 'failed';
  }
  try {
    await fetchImpl(`${base}/auth/v1/logout?scope=local`, {
      method: 'POST',
      headers: headers(input.config, { authorization: `Bearer ${verification.accessToken}` }),
    });
  } catch {
    // The verification session expires on its own; the password change below still goes ahead.
  }
  return (await updatePassword({ accessToken: input.accessToken, password: input.newPassword, config: input.config, fetch: fetchImpl })) ? 'ok' : 'failed';
}

/**
 * Permanently delete the signed-in user's account. The password is re-checked first, and the delete uses the
 * service key because users cannot delete themselves. GoTrue removes the user's sessions and OAuth grants with
 * the row, so every project is signed out. Data a project keeps in its own database is the project's to remove.
 */
export async function deleteAccount(input: {
  userId: string;
  email: string;
  password: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<'ok' | 'wrong_password' | 'failed'> {
  if (!input.config.serviceRoleKey) return 'failed';
  const fetchImpl = input.fetch ?? fetch;
  try {
    await signInWithUsername({ identifier: input.email, password: input.password, config: input.config, fetch: fetchImpl });
  } catch (error) {
    if (error instanceof HubAuthError && error.code === 'invalid_credentials') return 'wrong_password';
    return 'failed';
  }
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/admin/users/${encodeURIComponent(input.userId)}`, {
      method: 'DELETE',
      headers: headers(input.config, { apikey: input.config.serviceRoleKey, authorization: `Bearer ${input.config.serviceRoleKey}` }),
    });
    return response.ok ? 'ok' : 'failed';
  } catch {
    return 'failed';
  }
}

/** Revokes every session of the user: hub and every project. */
export async function signOutEverywhere(input: { accessToken: string; config: HubAuthConfig; fetch?: typeof fetch }): Promise<boolean> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/logout?scope=global`, {
      method: 'POST',
      headers: headers(input.config, { authorization: `Bearer ${input.accessToken}` }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function fetchHubUser(input: { accessToken: string; config: HubAuthConfig; fetch?: typeof fetch }): Promise<AuthUser | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: headers(input.config, { authorization: `Bearer ${input.accessToken}` }),
    });
    if (!response.ok) return null;
    return toUser(await response.json());
  } catch {
    return null;
  }
}

export { usernameToEmail as resolveUsernameEmail };

/** The `type` values a Supabase email link can carry for a `token_hash` exchange. */
export const EMAIL_LINK_TYPES = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'] as const;
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number];

/** Exchange an email link's token_hash (confirmation, recovery, magic link, invite, email change) for a session. */
export async function verifyEmailToken(input: {
  tokenHash: string;
  type: EmailLinkType;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<HubTokens | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/verify`, {
      method: 'POST',
      headers: headers(input.config),
      body: JSON.stringify({ token_hash: input.tokenHash, type: input.type }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; user?: unknown };
    const user = toUser(body.user);
    if (!body.access_token || !user) return null;
    return { accessToken: body.access_token, refreshToken: body.refresh_token, expiresIn: body.expires_in ?? 600, user };
  } catch {
    return null;
  }
}

// One refresh per refresh token, as on the project side (see next/refresh.ts). The provider rotates the refresh token on
// use and treats a second use of the old one as theft, so requests that carry the same cookie at once (several tabs,
// the catalogue header's /auth/session call, server components, prefetches) must share one exchange. A finished
// exchange is replayed for a short while to requests that still hold the spent token.
const HUB_REFRESH_REPLAY_MS = 30_000;
const HUB_REFRESH_MAX_ENTRIES = 200;
const hubRefreshes = new Map<string, { promise: Promise<HubTokens | null>; settledAt?: number }>();

/** Test hook: forget in-flight and replayable hub refreshes. */
export function clearHubRefreshCache(): void {
  hubRefreshes.clear();
}

/** Refresh a hub session with its refresh token. Returns null when the refresh token is invalid or unreachable. */
export function refreshHubSession(input: {
  refreshToken: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<HubTokens | null> {
  if (!input.refreshToken) return Promise.resolve(null);
  const now = Date.now();
  for (const [key, entry] of hubRefreshes) {
    if (entry.settledAt !== undefined && now - entry.settledAt > HUB_REFRESH_REPLAY_MS) hubRefreshes.delete(key);
  }
  for (const key of hubRefreshes.keys()) {
    if (hubRefreshes.size <= HUB_REFRESH_MAX_ENTRIES) break;
    hubRefreshes.delete(key);
  }
  const key = `${input.config.issuerUrl}\n${input.refreshToken}`;
  const existing = hubRefreshes.get(key);
  if (existing) return existing.promise;

  const entry: { promise: Promise<HubTokens | null>; settledAt?: number } = { promise: exchangeHubRefreshToken(input) };
  hubRefreshes.set(key, entry);
  void entry.promise.then((tokens) => {
    // A failure is not replayed: the next request tries again, so an outage does not stick.
    if (tokens) entry.settledAt = Date.now();
    else if (hubRefreshes.get(key) === entry) hubRefreshes.delete(key);
  });
  return entry.promise;
}

async function exchangeHubRefreshToken(input: {
  refreshToken: string;
  config: HubAuthConfig;
  fetch?: typeof fetch;
}): Promise<HubTokens | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.config.issuerUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: headers(input.config),
      body: JSON.stringify({ refresh_token: input.refreshToken }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; user?: unknown };
    const user = toUser(body.user);
    if (!body.access_token || !user) return null;
    return { accessToken: body.access_token, refreshToken: body.refresh_token, expiresIn: body.expires_in ?? 600, user };
  } catch {
    return null;
  }
}
