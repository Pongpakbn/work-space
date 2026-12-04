import type { Ref } from 'react';
export interface ErrorSummaryItem {
    /** Field id, used by the fragment link and to move focus. */
    id: string;
    label: string;
}
export interface ErrorSummaryProps {
    items: readonly ErrorSummaryItem[];
    ref?: Ref<HTMLDivElement>;
}
/** Shown only when two or more fields are invalid; focus moves here on submit. */
export declare function ErrorSummary({ items, ref }: ErrorSummaryProps): import("react").JSX.Element | null;
//# sourceMappingURL=error-summary.d.ts.map