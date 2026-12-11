// Next.js route handlers for a project: /auth/login, /auth/callback, /auth/logout, /auth/token.
// They use only the standard Request/Response API, so they run unchanged in Node and in tests.
import {
  clearCookie,
  cookieNames,
  parseCookies,
  serializeCookie,
  transactionCookieName,
  TRANSACTION_MAX_AGE_SECONDS,
  createLoginTransaction,
  parseTransaction,
  serializeTransaction,
  statesMatch,
  transactionExpired,
  isSameOrigin,
  sanitizeNextPath,
  createCodeChallenge,
  hasAccess,
} from '../core/index.js';
import type { ProjectAuthConfig } from '../config/index.js';
import type { AuthUser, WorkspaceSession } from '../core/types.js';
import { exchangeAuthorizationCode, revokeAllSessions, ProviderError } from './provider.js';
import { refreshShared } from './refresh.js';
import { verifyJwt, type JwtClaims } from './jwt.js';

const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface AuthRouteDeps {
  fetch?: typeof fetch;
  /** Test hook: replace JWT verification with a deterministic check. */
  verifyToken?: (token: string, nonce?: string) => Promise<JwtClaims | null>;
}

export interface AuthRoutes {
  login(request: Request): Promise<Response>;
  callback(request: Request): Promise<Response>;
  logout(request: Request): Promise<Response>;
  token(request: Request): Promise<Response>;
}

function secureCookies(config: ProjectAuthConfig): boolean {
  return new URL(config.appUrl).protocol === 'https:';
}

function names(config: ProjectAuthConfig) {
  return cookieNames(secureCookies(config));
}

function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ location });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

function json(body: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

function errorLocation(config: ProjectAuthConfig, reason: 'session' | 'reset' | 'confirm' = 'session'): string {
  return `${config.appUrl}/auth/error?reason=${reason}`;
}

export function userFromClaims(claims: JwtClaims): AuthUser {
  const metadata = claims.user_metadata ?? {};
  const username = typeof metadata.username === 'string' ? metadata.username : undefined;
  const displayName = typeof metadata.display_name === 'string' ? metadata.display_name : typeof metadata.full_name === 'string' ? metadata.full_name : undefined;
  const avatar = typeof metadata.avatar === 'string' ? metadata.avatar : undefined;
  return { id: claims.sub, email: claims.email, username, displayName, avatar };
}

/**
 * A token check has three outcomes. `unavailable` means the key set could not be fetched: nothing is known about the
 * token, so callers answer 503 and keep the cookies instead of signing the person out during a provider outage.
 */
export type TokenVerdict = { status: 'valid'; claims: JwtClaims } | { status: 'invalid' } | { status: 'unavailable' };

function verdict(result: Awaited<ReturnType<typeof verifyJwt>>): TokenVerdict {
  if (result.valid) return { status: 'valid', claims: result.claims };
  return result.reason === 'jwks_unavailable' ? { status: 'unavailable' } : { status: 'invalid' };
}

/** A project access token: `aud` is `authenticated` and `client_id` must be this project's client. */
export async function verifyAccessToken(config: ProjectAuthConfig, token: string, deps: AuthRouteDeps): Promise<TokenVerdict> {
  if (deps.verifyToken) {
    const claims = await deps.verifyToken(token);
    return claims ? { status: 'valid', claims } : { status: 'invalid' };
  }
  return verdict(await verifyJwt(token, { issuerUrl: config.issuerUrl, clientId: config.clientId, fetch: deps.fetch }));
}

/** An ID token from the code exchange: `aud` is the client id, it carries no `client_id`, and the nonce must match. */
async function verifyIdToken(config: ProjectAuthConfig, token: string, nonce: string, deps: AuthRouteDeps): Promise<TokenVerdict> {
  if (deps.verifyToken) {
    const claims = await deps.verifyToken(token, nonce);
    return claims ? { status: 'valid', claims } : { status: 'invalid' };
  }
  return verdict(await verifyJwt(token, { issuerUrl: config.issuerUrl, audience: config.clientId, nonce, fetch: deps.fetch }));
}

/** The provider refused the refresh token itself (revoked, reused, expired): the session is over. */
function refreshRejected(error: unknown): boolean {
  return error instanceof ProviderError && error.status >= 400 && error.status < 500;
}

function accessCookie(config: ProjectAuthConfig, token: string, maxAge: number): string {
  return serializeCookie(names(config).access, token, { secure: secureCookies(config), maxAge, sameSite: 'Lax' });
}

function refreshCookie(config: ProjectAuthConfig, token: string): string {
  return serializeCookie(names(config).refresh, token, { secure: secureCookies(config), maxAge: REFRESH_MAX_AGE_SECONDS, sameSite: 'Lax' });
}

function clearAuthCookies(config: ProjectAuthConfig): string[] {
  const cookie = names(config);
  const options = { secure: secureCookies(config), maxAge: 0, sameSite: 'Lax' as const };
  return [clearCookie(cookie.access, options), clearCookie(cookie.refresh, options), clearCookie(cookie.transaction, options)];
}

export function createAuthRoutes(config: ProjectAuthConfig, deps: AuthRouteDeps = {}): AuthRoutes {
  const cookie = names(config);
  const redirectUri = `${config.appUrl}/auth/callback`;

  return {
    async login(request) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
      const url = new URL(request.url);
      const returnTo = sanitizeNextPath(url.searchParams.get('returnTo')) ?? '/';
      const transaction = await createLoginTransaction({ returnTo });
      const authorize = new URL(`${config.issuerUrl.replace(/\/$/, '')}/auth/v1/oauth/authorize`);
      authorize.searchParams.set('response_type', 'code');
      authorize.searchParams.set('client_id', config.clientId);
      authorize.searchParams.set('redirect_uri', redirectUri);
      authorize.searchParams.set('code_challenge', await createCodeChallenge(transaction.verifier));
      authorize.searchParams.set('code_challenge_method', 'S256');
      authorize.searchParams.set('state', transaction.state);
      authorize.searchParams.set('nonce', transaction.nonce);
      authorize.searchParams.set('scope', 'openid email profile');
      return redirect(authorize.toString(), [
        serializeCookie(transactionCookieName(cookie.transaction, transaction.state) ?? cookie.transaction, serializeTransaction(transaction), {
          secure: secureCookies(config),
          maxAge: TRANSACTION_MAX_AGE_SECONDS,
          sameSite: 'Lax',
        }),
      ]);
    },

    async callback(request) {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      const url = new URL(request.url);
      const jar = parseCookies(request.headers.get('cookie'));
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const providerError = url.searchParams.get('error');
      const txName = transactionCookieName(cookie.transaction, state) ?? cookie.transaction;
      const transaction = parseTransaction(jar[txName]);
      // Only this attempt's cookie is cleared: another tab may still be mid-login with its own.
      const clearTransaction = clearCookie(txName, { secure: secureCookies(config), maxAge: 0 });

      if (providerError || !code || !state || !transaction || transactionExpired(transaction) || !statesMatch(transaction.state, state)) {
        return redirect(errorLocation(config, 'session'), [clearTransaction]);
      }

      let tokens;
      try {
        tokens = await exchangeAuthorizationCode({
          issuerUrl: config.issuerUrl,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          code,
          redirectUri,
          codeVerifier: transaction.verifier,
          fetch: deps.fetch,
        });
      } catch {
        return redirect(errorLocation(config, 'session'), [clearTransaction]);
      }

      // The access token is what the project keeps and later verifies, so it must pass on its own. The ID token, when
      // present, proves the nonce and must name the same person.
      const fail = () => redirect(errorLocation(config, 'session'), [clearTransaction]);
      const access = await verifyAccessToken(config, tokens.accessToken, deps);
      if (access.status !== 'valid') return fail();
      if (tokens.idToken) {
        const id = await verifyIdToken(config, tokens.idToken, transaction.nonce, deps);
        if (id.status !== 'valid' || id.claims.sub !== access.claims.sub) return fail();
      }

      const cookies = [
        accessCookie(config, tokens.accessToken, tokens.expiresIn),
        clearTransaction,
      ];
      if (tokens.refreshToken) cookies.push(refreshCookie(config, tokens.refreshToken));
      return redirect(transaction.returnTo, cookies);
    },

    async logout(request) {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
      const origin = request.headers.get('origin');
      if (!isSameOrigin(request.url, origin, config.appUrl)) return json({ error: 'forbidden' }, 403);
      const jar = parseCookies(request.headers.get('cookie'));
      const next = `${config.hubUrl}/logged-out?return=${encodeURIComponent(config.appUrl)}`;
      const signedOut = () => json({ next }, 200, clearAuthCookies(config));

      // Revoking needs a live access token. An expired one is refused by the provider, which would leave every other
      // project signed in, so refresh first when the cookie is missing or no longer verifies.
      let accessToken = jar[cookie.access];
      const refreshToken = jar[cookie.refresh];
      const rotated: string[] = [];
      const current = accessToken ? await verifyAccessToken(config, accessToken, deps) : ({ status: 'invalid' } as const);
      if (current.status === 'invalid') {
        if (!refreshToken) return signedOut();
        try {
          const refreshed = await refreshShared({
            issuerUrl: config.issuerUrl,
            clientId: config.clientId,
            clientSecret: config.clientSecret,
            refreshToken,
            fetch: deps.fetch,
          });
          accessToken = refreshed.accessToken;
          rotated.push(accessCookie(config, refreshed.accessToken, refreshed.expiresIn));
          if (refreshed.refreshToken) rotated.push(refreshCookie(config, refreshed.refreshToken));
        } catch (error) {
          // A refresh token the provider refuses means there is no session left to revoke.
          if (refreshRejected(error)) return signedOut();
          return json({ error: 'revoke_failed' }, 502);
        }
      }
      // `unavailable` (key set down) still revokes with the cookie as it is: the provider checks it itself.

      const revoked = await revokeAllSessions({ issuerUrl: config.issuerUrl, accessToken: accessToken!, fetch: deps.fetch });
      // Keep the cookies (with any rotated tokens) so "Sign out" can be retried; clearing them here would hide a
      // session that is still alive in every other project.
      if (!revoked) return json({ error: 'revoke_failed' }, 502, rotated);
      return signedOut();
    },

    async token(request) {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET' } });
      if (request.headers.get('x-wds-auth') !== '1') return json({ error: 'forbidden' }, 403);
      const site = request.headers.get('sec-fetch-site');
      if (site && site !== 'same-origin') return json({ error: 'forbidden' }, 403);
      const origin = request.headers.get('origin');
      if (origin && !isSameOrigin(request.url, origin, config.appUrl)) return json({ error: 'forbidden' }, 403);

      const jar = parseCookies(request.headers.get('cookie'));
      const accessToken = jar[cookie.access];
      const refreshToken = jar[cookie.refresh];
      // `?refresh=1`: swap in a fresh token even if this one is still valid (the profile changed, claims must follow).
      const forceRefresh = new URL(request.url).searchParams.get('refresh') === '1';
      // A forced refresh is only a request for newer claims: when it cannot be done, the access token that still
      // verifies is a better answer than an error, so it is kept as the fallback.
      let fallback: (() => Response) | null = null;
      if (accessToken) {
        const current = await verifyAccessToken(config, accessToken, deps);
        if (current.status === 'valid') {
          const answer = () =>
            hasAccess(userFromClaims(current.claims), config.access) ? tokenJson(current.claims, accessToken) : json({ error: 'forbidden' }, 403);
          if (!(forceRefresh && refreshToken)) return answer();
          fallback = answer;
        } else if (current.status === 'unavailable') {
          return json({ error: 'unavailable' }, 503);
        }
      }
      if (!refreshToken) return json({ error: 'unauthenticated' }, 401, clearAuthCookies(config));

      try {
        const refreshed = await refreshShared({
          issuerUrl: config.issuerUrl,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          refreshToken,
          fetch: deps.fetch,
        });
        // Store the rotated tokens whatever happens next: the old refresh token is spent.
        const cookies = [accessCookie(config, refreshed.accessToken, refreshed.expiresIn)];
        if (refreshed.refreshToken) cookies.push(refreshCookie(config, refreshed.refreshToken));
        const fresh = await verifyAccessToken(config, refreshed.accessToken, deps);
        if (fresh.status === 'unavailable') return json({ error: 'unavailable' }, 503, cookies);
        if (fresh.status === 'invalid') return json({ error: 'unauthenticated' }, 401, clearAuthCookies(config));
        if (!hasAccess(userFromClaims(fresh.claims), config.access)) return json({ error: 'forbidden' }, 403, cookies);
        return tokenJson(fresh.claims, refreshed.accessToken, cookies);
      } catch (error) {
        // Do not clear the cookies: a parallel request may have just rotated them, and clearing here would wipe
        // the new pair. A session that is really gone is replaced when the person signs in again.
        if (fallback) return fallback();
        if (refreshRejected(error)) return json({ error: 'unauthenticated' }, 401);
        return json({ error: 'unavailable' }, 503);
      }
    },
  };
}

function tokenJson(claims: JwtClaims, accessToken: string, cookies: string[] = []): Response {
  const body: { accessToken: string; expiresAt: number; user: AuthUser } = {
    accessToken,
    expiresAt: claims.exp * 1000,
    user: userFromClaims(claims),
  };
  return json(body, 200, cookies);
}

export function sessionFromClaims(claims: JwtClaims): WorkspaceSession {
  return { user: userFromClaims(claims), expiresAt: claims.exp * 1000 };
}

export interface AuthRouteHandlerContext {
  params?: Promise<Record<string, string | string[] | undefined>> | Record<string, string | string[] | undefined>;
}

export interface AuthRouteHandlers {
  GET(request: Request, context?: AuthRouteHandlerContext): Promise<Response>;
  HEAD(request: Request, context?: AuthRouteHandlerContext): Promise<Response>;
  POST(request: Request, context?: AuthRouteHandlerContext): Promise<Response>;
}

async function resolveAuthAction(request: Request, context?: AuthRouteHandlerContext): Promise<string | null> {
  if (context?.params) {
    const params = await context.params;
    const raw = params.auth ?? Object.values(params)[0];
    if (Array.isArray(raw)) return raw.length === 1 ? raw[0] ?? null : null;
    if (typeof raw === 'string') return raw;
  }
  const pathname = new URL(request.url).pathname.replace(/\/+$/, '');
  const match = pathname.match(/\/auth\/([^/]+)$/);
  return match ? match[1] : null;
}

/**
 * Next.js App Router catch-all handler for `app/auth/[...auth]/route.ts`.
 * Dispatches GET/HEAD for `login`, `callback`, `token` and POST for `logout`; returns 404 for unknown routes.
 */
export function createAuthRouteHandler(config: ProjectAuthConfig, deps: AuthRouteDeps = {}): AuthRouteHandlers {
  const routes = createAuthRoutes(config, deps);

  const handleGet = async (request: Request, context?: AuthRouteHandlerContext): Promise<Response> => {
    const action = await resolveAuthAction(request, context);
    if (action === 'login') return routes.login(request);
    if (action === 'callback') return routes.callback(request);
    if (action === 'token') return routes.token(request);
    if (action === 'logout') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
    return new Response('Not found', { status: 404 });
  };

  const handlePost = async (request: Request, context?: AuthRouteHandlerContext): Promise<Response> => {
    const action = await resolveAuthAction(request, context);
    if (action === 'logout') return routes.logout(request);
    if (action === 'login' || action === 'callback' || action === 'token') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET' } });
    }
    return new Response('Not found', { status: 404 });
  };

  return { GET: handleGet, HEAD: handleGet, POST: handlePost };
}
