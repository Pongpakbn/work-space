import type { AuthLang } from '../core/types.js';
export type AuthMessageKey = string;
export type AuthMessages = Readonly<Record<string, string>>;
export declare const authMessages: Readonly<Record<AuthLang, AuthMessages>>;
export declare function translate(lang: AuthLang, key: string, vars?: Record<string, string | number>): string;
export declare function messageKeys(): string[];
//# sourceMappingURL=messages.d.ts.map