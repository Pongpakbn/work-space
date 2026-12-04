import { type ReactNode } from 'react';
import type { AuthUser } from '../core/types.js';
export interface WorkspaceSessionState {
    ready: boolean;
    user: AuthUser | null;
    signOut(): Promise<boolean>;
}
export interface WorkspaceAuthProviderProps {
    children: ReactNode;
    /** Token route in a project, or a same-origin session route in the hub. */
    tokenUrl?: string;
    logoutUrl?: string;
    fetch?: typeof fetch;
    /** Recheck on window focus so a sign-out elsewhere is noticed when the user comes back. */
    recheckOnFocus?: boolean;
}
export declare function WorkspaceAuthProvider({ children, tokenUrl, logoutUrl, fetch: fetchImpl, recheckOnFocus }: WorkspaceAuthProviderProps): import("react").JSX.Element;
export declare function useWorkspaceSession(): WorkspaceSessionState;
//# sourceMappingURL=provider.d.ts.map