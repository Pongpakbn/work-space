// Next.js route handlers for a project: /auth/login, /auth/callback, /auth/logout, /auth/token.
// They use only the standard Request/Response API, so they run unchanged in Node and in tests.
import {
  clearCookie,
  cookieNames,
  parseCookies,
  serializeCookie,
  TRANSACTION_MAX_AGE_SECONDS,
  createLoginTransaction,
  parseTransaction,
  serializeTransaction,
  statesMatch,
  transactionExpired,
  isSameOrigin,
  sanitizeNextPath,
  createCodeChallenge,
} from '../core/index.js';
import type { ProjectAuthConfig } from '../config/index.js';
import type { AuthUser, WorkspaceSession } from '../core/types.js';
import { exchangeAuthorizationCode, refreshAccessToken, revokeAllSessions, ProviderError } from './provider.js';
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
  return { id: claims.sub, email: claims.email, username, displayName };
}

async function verify(config: ProjectAuthConfig, token: string, nonce: string | undefined, deps: AuthRouteDeps): Promise<JwtClaims | null> {
  if (deps.verifyToken) return deps.verifyToken(token, nonce);
  const result = await verifyJwt(token, { issuerUrl: config.issuerUrl, clientId: config.clientId, nonce, fetch: deps.fetch });
  return result.valid ? result.claims : null;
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
        serializeCookie(cookie.transaction, serializeTransaction(transaction), {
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
      const transaction = parseTransaction(jar[cookie.transaction]);
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const providerError = url.searchParams.get('error');

      if (providerError || !code || !state || !transaction || transactionExpired(transaction) || !statesMatch(transaction.state, state)) {
        return redirect(errorLocation(config, 'session'), [clearCookie(cookie.transaction, { secure: secureCookies(config), maxAge: 0 })]);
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
        return redirect(errorLocation(config, 'session'), [clearCookie(cookie.transaction, { secure: secureCookies(config), maxAge: 0 })]);
      }

      const claims = await verify(config, tokens.idToken ?? tokens.accessToken, tokens.idToken ? transaction.nonce : undefined, deps);
      if (!claims) {
        return redirect(errorLocation(config, 'session'), [clearCookie(cookie.transaction, { secure: secureCookies(config), maxAge: 0 })]);
      }

      const cookies = [
        accessCookie(config, tokens.accessToken, tokens.expiresIn),
        clearCookie(cookie.transaction, { secure: secureCookies(config), maxAge: 0 }),
      ];
      if (tokens.refreshToken) cookies.push(refreshCookie(config, tokens.refreshToken));
      return redirect(transaction.returnTo, cookies);
    },

    async logout(request) {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
      const origin = request.headers.get('origin');
      if (!isSameOrigin(request.url, origin, config.appUrl)) return json({ error: 'forbidden' }, 403);
      const jar = parseCookies(request.headers.get('cookie'));
      const accessToken = jar[cookie.access];
      if (accessToken) {
        await revokeAllSessions({ issuerUrl: config.issuerUrl, accessToken, fetch: deps.fetch });
      }
      const next = `${config.hubUrl}/logged-out?return=${encodeURIComponent(config.appUrl)}`;
      return json({ next }, 200, clearAuthCookies(config));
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
      const cookies: string[] = [];
      let current = accessToken;

      if (current) {
        const claims = await verify(config, current, undefined, deps);
        if (claims) return tokenJson(claims, current);
      }
      if (!refreshToken) return json({ error: 'unauthenticated' }, 401, clearAuthCookies(config));

      try {
        const refreshed = await refreshAccessToken({
          issuerUrl: config.issuerUrl,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          refreshToken,
          fetch: deps.fetch,
        });
        const claims = await verify(config, refreshed.idToken ?? refreshed.accessToken, undefined, deps);
        if (!claims) return json({ error: 'unauthenticated' }, 401, clearAuthCookies(config));
        cookies.push(accessCookie(config, refreshed.accessToken, refreshed.expiresIn));
        if (refreshed.refreshToken) cookies.push(refreshCookie(config, refreshed.refreshToken));
        current = refreshed.accessToken;
        return tokenJson(claims, current, cookies);
      } catch {
        return json({ error: 'unauthenticated' }, 401, clearAuthCookies(config));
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
