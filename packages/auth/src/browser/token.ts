// Browser helpers. The refresh token never reaches JavaScript: this module reads only the short-lived
// access token from the same-origin token route, caches it in memory and refreshes it just before expiry.
import type { AuthUser } from '../core/types.js';

export interface TokenResponse {
  accessToken: string;
  expiresAt: number;
  user: AuthUser;
}

export interface TokenCacheOptions {
  url?: string;
  fetch?: typeof fetch;
  /** Refresh this many milliseconds before expiry. */
  skewMs?: number;
}

export interface TokenCache {
  getAccessToken(): Promise<string | null>;
  getUser(): Promise<AuthUser | null>;
  clear(): void;
}

export function createTokenCache({ url = '/auth/token', fetch: fetchImpl = fetch, skewMs = 30_000 }: TokenCacheOptions = {}): TokenCache {
  let cached: TokenResponse | null = null;
  let inFlight: Promise<TokenResponse | null> | null = null;
  let generation = 0;

  const load = async (gen: number): Promise<TokenResponse | null> => {
    try {
      const response = await fetchImpl(url, { headers: { 'x-wds-auth': '1' }, credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return null;
      const body = (await response.json()) as TokenResponse;
      if (!body.accessToken || typeof body.expiresAt !== 'number' || !body.user?.id) return null;
      if (gen === generation) cached = body;
      return body;
    } catch {
      return null;
    }
  };

  const fresh = () => cached !== null && cached.expiresAt - skewMs > Date.now();

  const fetchNext = () => {
    if (!inFlight) {
      const gen = generation;
      const promise = load(gen).finally(() => {
        if (inFlight === promise) inFlight = null;
      });
      inFlight = promise;
    }
    return inFlight;
  };

  return {
    async getAccessToken() {
      if (fresh()) return cached!.accessToken;
      const result = await fetchNext();
      return result?.accessToken ?? null;
    },
    async getUser() {
      if (fresh()) return cached!.user;
      const result = await fetchNext();
      return result?.user ?? null;
    },
    clear() {
      generation += 1;
      cached = null;
      inFlight = null;
    },
  };
}

/** A fetch that adds the current access token, for data reads against the identity project's REST API. */
export function createAuthorizedFetch(cache: TokenCache, fetchImpl: typeof fetch = fetch) {
  return async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const token = await cache.getAccessToken();
    const headers = new Headers(init.headers);
    if (token) headers.set('authorization', `Bearer ${token}`);
    return fetchImpl(input, { ...init, headers });
  };
}

export interface SignOutOptions {
  logoutUrl?: string;
  fetch?: typeof fetch;
  navigate?: (url: string) => void;
}

/** POST, not a form: project CSPs set form-action 'self'. Returns the hub's signed-out URL on success. */
export async function signOut({ logoutUrl = '/auth/logout', fetch: fetchImpl = fetch, navigate }: SignOutOptions = {}): Promise<boolean> {
  try {
    const response = await fetchImpl(logoutUrl, { method: 'POST', credentials: 'same-origin', headers: { accept: 'application/json' } });
    if (!response.ok) return false;
    const body = (await response.json()) as { next?: string };
    if (!body.next) return false;
    (navigate ?? ((url: string) => window.location.assign(url)))(body.next);
    return true;
  } catch {
    return false;
  }
}
