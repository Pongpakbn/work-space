import type { AuthLang } from './types.js';
export interface AuthCookieNames {
    access: string;
    refresh: string;
    transaction: string;
}
export interface CookieOptions {
    secure?: boolean;
    maxAge?: number;
    sameSite?: 'Lax' | 'Strict' | 'None';
    path?: string;
}
export declare function cookieNames(secure?: boolean): AuthCookieNames;
export declare function serializeCookie(name: string, value: string, options?: CookieOptions): string;
export declare function clearCookie(name: string, options?: CookieOptions): string;
export declare function parseCookies(header: string | null | undefined): Record<string, string>;
export declare function appendSetCookie(headers: Headers, cookie: string): void;
export declare const AUTH_LANGUAGE_COOKIE = "wds-auth-lang";
export declare function parseLang(value: string | null | undefined): AuthLang;
//# sourceMappingURL=cookies.d.ts.map