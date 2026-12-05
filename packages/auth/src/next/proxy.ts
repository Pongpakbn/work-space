// Route protection for a project's proxy/middleware. The caller keeps its own CSP logic and only asks
// this function for a decision; nothing here reads the Host header.
import { cookieNames, parseCookies, clearCookie, serializeCookie, authPolicy, hasAccess, isProtectedPath, sanitizeNextPath } from '../core/index.js';
import type { ProjectAuthConfig } from '../config/index.js';
import type { AuthUser, WorkspaceSession } from '../core/types.js';
import { ProviderError } from './provider.js';
import { refreshShared } from './refresh.js';
import type { JwtClaims } from './jwt.js';
import { userFromClaims, verifyAccessToken, type AuthRouteDeps } from './routes.js';

const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface AuthProxyResult {
  /** `unavailable`: the key set or token endpoint could not be reached. Answer 503 and keep the person signed in. */
  type: 'next' | 'redirect' | 'deny' | 'misconfigured' | 'unavailable';
  user?: AuthUser;
  session?: WorkspaceSession;
  location?: string;
  status?: 403 | 503;
  /** Set-Cookie values the caller must attach to whatever response it returns. */
  cookies: string[];
}

function secureCookies(config: ProjectAuthConfig): boolean {
  return new URL(config.appUrl).protocol === 'https:';
}

function cookieOptions(config: ProjectAuthConfig) {
  return { secure: secureCookies(config), sameSite: 'Lax' as const };
}

export function buildLoginUrl(config: ProjectAuthConfig, returnTo: string): string {
  const safe = sanitizeNextPath(returnTo) ?? '/';
  return `${config.appUrl}/auth/login?returnTo=${encodeURIComponent(safe)}`;
}

async function verify(config: ProjectAuthConfig, token: string, deps: AuthRouteDeps): Promise<JwtClaims | null> {
  const result = await verifyAccessToken(config, token, deps);
  return result.status === 'valid' ? result.claims : null;
}

function unavailable(cookies: string[]): AuthProxyResult {
  return { type: 'unavailable', status: 503, cookies };
}

export async function authProxy(request: Request, config: ProjectAuthConfig, deps: AuthRouteDeps = {}): Promise<AuthProxyResult> {
  const url = new URL(request.url);
  if (!isProtectedPath(url.pathname, config.protectedPaths, config.publicPaths)) return { type: 'next', cookies: [] };

  const names = cookieNames(secureCookies(config));
  const jar = parseCookies(request.headers.get('cookie'));
  const accessToken = jar[names.access];
  const refreshToken = jar[names.refresh];
  const cookies: string[] = [];

  let claims: JwtClaims | null = null;
  // The provider refused the refresh token. It may only be spent because a parallel request just rotated it, in
  // which case that request is writing the new cookies and ours must not clear them.
  let refreshRefused = false;
  if (accessToken) {
    const current = await verifyAccessToken(config, accessToken, deps);
    // Do not refresh during a key-set outage: the new token could not be checked either, and the rotation would be wasted.
    if (current.status === 'unavailable') return unavailable([]);
    if (current.status === 'valid') claims = current.claims;
  }

  if (!claims && refreshToken) {
    try {
      const refreshed = await refreshShared({
        issuerUrl: config.issuerUrl,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        refreshToken,
        fetch: deps.fetch,
      });
      // The old refresh token is spent: store the rotated pair before anything else can fail.
      cookies.push(serializeCookie(names.access, refreshed.accessToken, { ...cookieOptions(config), maxAge: refreshed.expiresIn }));
      if (refreshed.refreshToken) cookies.push(serializeCookie(names.refresh, refreshed.refreshToken, { ...cookieOptions(config), maxAge: REFRESH_MAX_AGE_SECONDS }));
      const fresh = await verifyAccessToken(config, refreshed.accessToken, deps);
      if (fresh.status === 'unavailable') return unavailable(cookies);
      if (fresh.status === 'valid') claims = fresh.claims;
      else cookies.length = 0;
    } catch (error) {
      // Only a refusal from the provider ends the session; a network or server error is an outage.
      if (!(error instanceof ProviderError && error.status >= 400 && error.status < 500)) return unavailable([]);
      refreshRefused = true;
    }
  }

  if (!claims) {
    return {
      type: 'redirect',
      location: buildLoginUrl(config, `${url.pathname}${url.search}`),
      cookies: refreshRefused
        ? cookies
        : [
            ...cookies,
            clearCookie(names.access, { ...cookieOptions(config), maxAge: 0 }),
            clearCookie(names.refresh, { ...cookieOptions(config), maxAge: 0 }),
          ],
    };
  }

  const user = userFromClaims(claims);
  if (!hasAccess(user, config.access)) {
    return { type: 'deny', status: 403, user, session: { user, expiresAt: claims.exp * 1000 }, cookies };
  }

  return { type: 'next', user, session: { user, expiresAt: claims.exp * 1000 }, cookies };
}

/** Server components and server actions call this again: defence in depth, like the existing layouts. */
export async function getSession(request: Request, config: ProjectAuthConfig, deps: AuthRouteDeps = {}): Promise<WorkspaceSession | null> {
  const names = cookieNames(secureCookies(config));
  const token = parseCookies(request.headers.get('cookie'))[names.access];
  if (!token) return null;
  const claims = await verify(config, token, deps);
  if (!claims) return null;
  const user = userFromClaims(claims);
  if (!hasAccess(user, config.access)) return null;
  return { user, expiresAt: claims.exp * 1000 };
}

export async function requireSession(request: Request, config: ProjectAuthConfig, deps: AuthRouteDeps = {}): Promise<WorkspaceSession | null> {
  return getSession(request, config, deps);
}

export function misconfiguredResponse(): AuthProxyResult {
  return { type: 'misconfigured', status: 503, cookies: [] };
}

/** Attach the Set-Cookie values from a proxy result to the response the app is about to return. */
export function applyAuthCookies(response: Response, cookies: readonly string[]): Response {
  if (cookies.length === 0) return response;
  const headers = new Headers(response.headers);
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function proxyPolicy(config: ProjectAuthConfig | null, nodeEnv: string | undefined) {
  return authPolicy({ configured: config !== null, nodeEnv });
}
