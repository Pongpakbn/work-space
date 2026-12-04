import type { AuthUser } from './types.js';
export type AuthMode = 'required' | 'open' | 'misconfigured';
export type AccessPolicy = {
    kind: 'any-user';
} | {
    kind: 'user-ids';
    userIds: readonly string[];
};
export interface AuthPolicyInput {
    configured: boolean;
    nodeEnv: string | undefined;
}
export declare function authPolicy({ configured, nodeEnv }: AuthPolicyInput): AuthMode;
export declare function normalizePath(pathname: string): string;
/** Prefix match, like the projects' existing proxies: `/` covers everything. */
export declare function matchesPath(pathname: string, prefixes: readonly string[]): boolean;
export declare function isProtectedPath(pathname: string, protectedPaths: readonly string[], publicPaths: readonly string[]): boolean;
export declare function hasAccess(user: Pick<AuthUser, 'id'>, policy: AccessPolicy): boolean;
//# sourceMappingURL=policy.d.ts.map