export interface AccountMenuProps {
    user: {
        displayName?: string;
        username?: string;
        email?: string;
    };
    accountHref?: string;
    logoutUrl?: string;
    compact?: boolean;
}
export declare function AccountMenu({ user, accountHref, logoutUrl, compact }: AccountMenuProps): import("react").JSX.Element;
//# sourceMappingURL=account-menu.d.ts.map