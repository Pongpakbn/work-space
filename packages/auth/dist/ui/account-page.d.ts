import { type ReactNode } from 'react';
import type { AuthUser } from '../core/types.js';
import { type AuthActionResult } from './action-types.js';
export interface AccountProject {
    id: string;
    name: string;
    host: string;
    href: string;
    /** `open`: every account may enter. `member`: the account has been granted access. */
    access: 'open' | 'member';
    mark?: ReactNode;
}
export interface AccountPageProps {
    user: AuthUser;
    projects: readonly AccountProject[];
    saveProfile(input: {
        displayName: string;
    }): Promise<AuthActionResult>;
    changePassword(input: {
        currentPassword: string;
        password: string;
        confirmPassword: string;
    }): Promise<AuthActionResult>;
    logoutUrl?: string;
}
export declare function AccountPage({ user, projects, saveProfile, changePassword, logoutUrl }: AccountPageProps): import("react").JSX.Element;
//# sourceMappingURL=account-page.d.ts.map