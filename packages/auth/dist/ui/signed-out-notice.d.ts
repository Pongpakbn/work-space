export interface SignedOutNoticeProps {
    /** Only when `return` exactly matched a registered origin. */
    returnProject?: {
        name: string;
        origin: string;
    } | null;
    accessTokenMinutes?: number;
    signInHref?: string;
    resetHref?: string;
}
export declare function SignedOutNotice({ returnProject, accessTokenMinutes, signInHref, resetHref }: SignedOutNoticeProps): import("react").JSX.Element;
//# sourceMappingURL=signed-out-notice.d.ts.map