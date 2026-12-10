// One refresh per refresh token. The provider rotates the refresh token on use and treats a second use of the
// old one as theft, so two requests that arrive together with the same cookie (a new tab, a page plus its
// prefetches) must not both go to the provider. The first call does the exchange; calls for the same token
// that arrive while it runs, or shortly after, get the same result and each write the same rotated cookies.
import { refreshAccessToken, type TokenSet } from './provider.js';

/** How long a finished exchange is replayed to requests that still carry the spent refresh token. */
export const REFRESH_REPLAY_MS = 30_000;
const MAX_ENTRIES = 200;

interface Entry {
  promise: Promise<TokenSet>;
  settledAt?: number;
}

const entries = new Map<string, Entry>();

export interface SharedRefreshInput {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetch?: typeof fetch;
  now?: number;
}

function purge(now: number): void {
  for (const [key, entry] of entries) {
    if (entry.settledAt !== undefined && now - entry.settledAt > REFRESH_REPLAY_MS) entries.delete(key);
  }
  // Bound the memory a flood of distinct tokens could take: drop the oldest first (Map keeps insertion order).
  for (const key of entries.keys()) {
    if (entries.size <= MAX_ENTRIES) break;
    entries.delete(key);
  }
}

export function refreshShared(input: SharedRefreshInput): Promise<TokenSet> {
  const now = input.now ?? Date.now();
  purge(now);
  const key = `${input.clientId}\n${input.refreshToken}`;
  const existing = entries.get(key);
  if (existing) return existing.promise;

  const entry: Entry = {
    promise: refreshAccessToken({
      issuerUrl: input.issuerUrl,
      clientId: input.clientId,
      clientSecret: input.clientSecret,
      refreshToken: input.refreshToken,
      fetch: input.fetch,
    }),
  };
  entries.set(key, entry);
  entry.promise.then(
    () => {
      entry.settledAt = input.now ?? Date.now();
    },
    () => {
      // A failure is not replayed: the next request tries again, so an outage does not stick.
      if (entries.get(key) === entry) entries.delete(key);
    },
  );
  return entry.promise;
}

export function clearRefreshCache(): void {
  entries.clear();
}
