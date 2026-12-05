// The fail-closed policy shared by every project: missing configuration is never "public" in production.
import type { AuthUser } from './types.js';

export type AuthMode = 'required' | 'open' | 'misconfigured';
export type AccessPolicy = { kind: 'any-user' } | { kind: 'user-ids'; userIds: readonly string[] };

export interface AuthPolicyInput {
  configured: boolean;
  nodeEnv: string | undefined;
}

export function authPolicy({ configured, nodeEnv }: AuthPolicyInput): AuthMode {
  if (configured) return 'required';
  return nodeEnv === 'production' ? 'misconfigured' : 'open';
}

export function normalizePath(pathname: string): string {
  if (!pathname.startsWith('/')) return `/${pathname}`;
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
}

/** Prefix match, like the projects' existing proxies: `/` covers everything. */
export function matchesPath(pathname: string, prefixes: readonly string[]): boolean {
  const path = normalizePath(pathname);
  return prefixes.some((prefix) => {
    const normalized = normalizePath(prefix);
    if (normalized === '/') return true;
    return path === normalized || path.startsWith(`${normalized}/`);
  });
}

export function isProtectedPath(pathname: string, protectedPaths: readonly string[], publicPaths: readonly string[]): boolean {
  if (matchesPath(pathname, publicPaths)) return false;
  return matchesPath(pathname, protectedPaths);
}

export function hasAccess(user: Pick<AuthUser, 'id'>, policy: AccessPolicy): boolean {
  if (policy.kind === 'any-user') return true;
  return policy.userIds.includes(user.id);
}
