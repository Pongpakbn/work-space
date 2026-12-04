export interface RedirectMatchOptions {
    /** Only for a local development allow-list. Production callers leave this false. */
    allowLocalhost?: boolean;
}
/**
 * Normalise one redirect URI for comparison: scheme, host (lowercase, punycode) and port, then the
 * path byte-for-byte. Query strings, fragments and userinfo are never valid in a callback URI.
 * Returns null for anything that is not an exact, absolute http(s) URI.
 */
export declare function normalizeRedirectUri(value: unknown, options?: RedirectMatchOptions): string | null;
/** Exact match against the reviewed redirect URIs of one OAuth client. No wildcards, no prefixes. */
export declare function matchRedirectUri(candidate: unknown, registered: readonly string[], options?: RedirectMatchOptions): boolean;
/**
 * A post-logout return origin is allowed only when it equals a registered origin exactly.
 * `https://vaultessed.vercel.app.evil.com` and `https://evilvaultessed.vercel.app` both fail.
 */
export declare function matchReturnOrigin(candidate: unknown, allowedOrigins: readonly string[], options?: RedirectMatchOptions): boolean;
/**
 * `next` and `returnTo` accept only a path on this site. Rejects protocol-relative (`//evil.com`),
 * backslash (`/\evil.com`, `%5c`), absolute URLs, `javascript:`, control characters, encoded
 * dot-segments that normalise to `//`, and anything over 2048 characters.
 */
export declare function sanitizeNextPath(value: unknown): string | null;
/** Same-origin check for state-changing requests (logout, token). */
export declare function isSameOrigin(requestUrl: string, origin: string | null, expectedOrigin: string): boolean;
//# sourceMappingURL=redirect.d.ts.map