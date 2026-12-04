import type { AuthFormErrorKey, AuthLang } from './types.js';
export type AuthErrorCode = 'invalid_credentials' | 'email_not_confirmed' | 'rate_limited' | 'offline' | 'network' | 'unavailable' | 'invalid_link' | 'access_denied' | 'generic';
/** Recognise common provider messages. Codes are preferred when the SDK supplies one. */
export declare function classifyAuthError(input: unknown): AuthErrorCode;
export declare function mapAuthError(input: unknown, _lang?: AuthLang): AuthFormErrorKey;
export declare function authErrorTitleKey(error: AuthFormErrorKey): `${AuthFormErrorKey}.title`;
export declare function authErrorBodyKey(error: AuthFormErrorKey): `${AuthFormErrorKey}.body`;
export declare class AuthConfigError extends Error {
    readonly issues: readonly string[];
    constructor(issues: readonly string[]);
}
//# sourceMappingURL=errors.d.ts.map