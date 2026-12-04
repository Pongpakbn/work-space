import { type ReactNode } from 'react';
import type { AuthLang } from '../core/types.js';
export interface AuthI18nValue {
    lang: AuthLang;
    setLang(lang: AuthLang): void;
    t(key: string, vars?: Record<string, string | number>): string;
}
export interface AuthI18nProviderProps {
    lang?: AuthLang;
    children: ReactNode;
    /** Persist the choice in a cookie so the next server render matches. */
    persist?: boolean;
}
export declare function AuthI18nProvider({ lang: initial, children, persist }: AuthI18nProviderProps): import("react").JSX.Element;
export declare function useAuthI18n(): AuthI18nValue;
//# sourceMappingURL=provider.d.ts.map