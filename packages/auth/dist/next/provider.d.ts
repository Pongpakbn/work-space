export interface TokenSet {
    accessToken: string;
    refreshToken?: string;
    idToken?: string;
    expiresIn: number;
    tokenType: string;
}
export interface ProviderDeps {
    fetch?: typeof fetch;
}
export declare class ProviderError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string);
}
export declare function exchangeAuthorizationCode(input: {
    issuerUrl: string;
    clientId: string;
    clientSecret: string;
    code: string;
    redirectUri: string;
    codeVerifier: string;
    fetch?: typeof fetch;
}): Promise<TokenSet>;
export declare function refreshAccessToken(input: {
    issuerUrl: string;
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    fetch?: typeof fetch;
}): Promise<TokenSet>;
/** Global sign-out revokes every session of this user: the hub and all projects. */
export declare function revokeAllSessions(input: {
    issuerUrl: string;
    accessToken: string;
    fetch?: typeof fetch;
}): Promise<boolean>;
export declare function fetchProviderUser(input: {
    issuerUrl: string;
    publishableKey: string;
    accessToken: string;
    fetch?: typeof fetch;
}): Promise<{
    id: string;
    email?: string;
} | null>;
//# sourceMappingURL=provider.d.ts.map