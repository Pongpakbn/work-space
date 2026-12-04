import type { ReactNode } from 'react';
import { type AuthStatusTone } from './auth-card.js';
export interface AuthStatusProps {
    title: string;
    body: string;
    icon?: ReactNode;
    tone?: AuthStatusTone;
    actions?: ReactNode;
    hint?: string;
    referenceCode?: string;
    /** Status screens are page-level states: focus the heading after load. */
    focusTitle?: boolean;
    children?: ReactNode;
}
export declare function AuthStatus({ title, body, icon, tone, actions, hint, referenceCode, focusTitle, children }: AuthStatusProps): import("react").JSX.Element;
export declare function AuthInlineAlert({ tone, title, children }: {
    tone: 'danger' | 'warning' | 'info' | 'success';
    title: string;
    children?: ReactNode;
}): import("react").JSX.Element;
//# sourceMappingURL=auth-status.d.ts.map