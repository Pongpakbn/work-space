import type { HubAuthConfig } from '../config/index.js';
import type { AuthUser } from '../core/types.js';
export interface HubTokens {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
    user: AuthUser;
}
export type HubAuthErrorCode = 'invalid_credentials' | 'email_not_confirmed' | 'rate_limited' | 'network' | 'unavailable' | 'username_taken' | 'generic';
export declare class HubAuthError extends Error {
    readonly code: HubAuthErrorCode;
    constructor(code: HubAuthErrorCode);
}
declare function usernameToEmail(config: HubAuthConfig, username: string, fetchImpl: typeof fetch): Promise<string | null>;
/**
 * Sign in with a username or an email. An unknown username still performs a sign-in with an unusable
 * address, so the caller shows one message for both cases and does not reveal whether an account exists.
 */
export declare function signInWithUsername(input: {
    identifier: string;
    password: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<HubTokens>;
export declare function registerAccount(input: {
    username: string;
    displayName: string;
    email: string;
    password: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<{
    needsConfirmation: boolean;
    tokens?: HubTokens;
}>;
/** Always resolves: the screen says "if this account exists, an email was sent". */
export declare function requestPasswordReset(input: {
    email: string;
    config: HubAuthConfig;
    redirectTo?: string;
    fetch?: typeof fetch;
}): Promise<void>;
export declare function updatePassword(input: {
    accessToken: string;
    password: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<boolean>;
export declare function updateDisplayName(input: {
    accessToken: string;
    displayName: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<boolean>;
/**
 * Change the password after proving the current one. The proof is a fresh password sign-in whose session
 * is closed again straight away (scope=local), so it leaves no stray session behind.
 */
export declare function changePassword(input: {
    accessToken: string;
    email: string;
    currentPassword: string;
    newPassword: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<'ok' | 'wrong_current' | 'failed'>;
/** Revokes every session of the user: hub and every project. */
export declare function signOutEverywhere(input: {
    accessToken: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<boolean>;
export declare function fetchHubUser(input: {
    accessToken: string;
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<AuthUser | null>;
export { usernameToEmail as resolveUsernameEmail };
/** Exchange an email link's token_hash (confirmation or recovery) for a session. */
export declare function verifyEmailToken(input: {
    tokenHash: string;
    type: 'signup' | 'recovery' | 'email';
    config: HubAuthConfig;
    fetch?: typeof fetch;
}): Promise<HubTokens | null>;
//# sourceMappingURL=client.d.ts.map