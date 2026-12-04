import type { AuthFieldErrorKey } from './types.js';
export declare const USERNAME_PATTERN: RegExp;
export declare const EMAIL_PATTERN: RegExp;
export declare const PASSWORD_MIN = 8;
export declare const PASSWORD_MAX = 72;
export declare const DISPLAY_NAME_MAX = 100;
export declare function countGraphemes(value: string): number;
export declare function validateIdentifier(value: string): AuthFieldErrorKey | undefined;
export declare function validateRequiredPassword(value: string): AuthFieldErrorKey | undefined;
export declare function validateEmail(value: string): AuthFieldErrorKey | undefined;
export declare function validateUsername(value: string): AuthFieldErrorKey | undefined;
export declare function validateDisplayName(value: string): AuthFieldErrorKey | undefined;
export declare function validateNewPassword(value: string): AuthFieldErrorKey | undefined;
export declare function validateConfirmPassword(password: string, confirm: string): AuthFieldErrorKey | undefined;
//# sourceMappingURL=validation.d.ts.map