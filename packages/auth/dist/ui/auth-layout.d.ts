import { type ReactNode } from 'react';
import type { AuthLang } from '../core/types.js';
export interface AuthLayoutProps {
    children: ReactNode;
    lang?: AuthLang;
    /** Screen title for document.title; omit on a page that sets its own metadata. */
    title?: string;
    /** Hide the language switch when a host app renders its own. */
    showLanguage?: boolean;
    /** `card` is the narrow sign-in card; `page` is the settings width used by the account page. */
    width?: 'card' | 'page';
}
export declare function AuthLayout({ children, lang, title, showLanguage, width }: AuthLayoutProps): import("react").JSX.Element;
//# sourceMappingURL=auth-layout.d.ts.map