import type { HubAuthConfig } from '../config/index.js';
/**
 * `pending`: the user has not approved this client yet; the hub validates it and then approves.
 * `approved`: GoTrue remembers an earlier approval and already returned the callback URL with the code.
 */
export type AuthorizationDetails = {
    kind: 'pending';
    authorizationId: string;
    clientId: string;
    redirectUri: string;
    scope?: string;
} | {
    kind: 'approved';
    authorizationId: string;
    redirectUrl: string;
};
export interface OAuthDeps {
    fetch?: typeof fetch;
}
/** Read the pending authorization so the hub can validate its client and redirect URI. */
export declare function getAuthorizationDetails(input: {
    config: HubAuthConfig;
    accessToken: string;
    authorizationId: string;
    fetch?: typeof fetch;
}): Promise<AuthorizationDetails | null>;
/** Approve a validated authorization; the provider returns the exact callback URL to redirect to. */
export declare function approveAuthorization(input: {
    config: HubAuthConfig;
    accessToken: string;
    authorizationId: string;
    fetch?: typeof fetch;
}): Promise<string | null>;
export declare function denyAuthorization(input: {
    config: HubAuthConfig;
    accessToken: string;
    authorizationId: string;
    fetch?: typeof fetch;
}): Promise<boolean>;
//# sourceMappingURL=oauth.d.ts.map