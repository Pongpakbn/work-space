import { type ReactNode } from 'react';
export type AuthStatusTone = 'neutral' | 'danger' | 'success' | 'warning';
export interface AuthCardProps {
    title: string;
    description?: ReactNode;
    icon?: ReactNode;
    iconTone?: AuthStatusTone;
    children?: ReactNode;
    footer?: ReactNode;
    /** Move focus to the h1 when the card replaces another screen (state change). */
    focusTitle?: boolean;
    /** Extra content between description and children (project context, alerts). */
    before?: ReactNode;
    titleId?: string;
}
export declare function AuthCard({ title, description, icon, iconTone: tone, children, footer, focusTitle, before, titleId }: AuthCardProps): import("react").JSX.Element;
//# sourceMappingURL=auth-card.d.ts.map