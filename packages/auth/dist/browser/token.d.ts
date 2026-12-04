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
export declare function createTokenCache({ url, fetch: fetchImpl, skewMs }?: TokenCacheOptions): TokenCache;
/** A fetch that adds the current access token, for data reads against the identity project's REST API. */
export declare function createAuthorizedFetch(cache: TokenCache, fetchImpl?: typeof fetch): (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
export interface SignOutOptions {
    logoutUrl?: string;
    fetch?: typeof fetch;
    navigate?: (url: string) => void;
}
/** POST, not a form: project CSPs set form-action 'self'. Returns the hub's signed-out URL on success. */
export declare function signOut({ logoutUrl, fetch: fetchImpl, navigate }?: SignOutOptions): Promise<boolean>;
//# sourceMappingURL=token.d.ts.map