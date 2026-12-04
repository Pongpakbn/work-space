import type { AuthUser } from '../core/types.js';
import type { HubAuthConfig } from '../config/index.js';
export interface HubSession {
    user: AuthUser;
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
}
export interface HubCookieNames {
    access: string;
    refresh: string;
}
export declare function hubCookieNames(secure?: boolean): HubCookieNames;
export declare function createHubSessionCookies(config: HubAuthConfig, session: {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
}): string[];
export declare function clearHubSessionCookies(config: HubAuthConfig): string[];
export declare function readHubSessionCookies(request: Request, config: HubAuthConfig): {
    accessToken?: string;
    refreshToken?: string;
};
/** Verify the hub's own session token. A hub session is a normal Supabase token, not an OAuth client token. */
export declare function getHubSession(request: Request, config: HubAuthConfig, deps?: {
    fetch?: typeof fetch;
}): Promise<HubSession | null>;
//# sourceMappingURL=session.d.ts.map