export function authPolicy({ configured, nodeEnv }) {
    if (configured)
        return 'required';
    return nodeEnv === 'production' ? 'misconfigured' : 'open';
}
export function normalizePath(pathname) {
    if (!pathname.startsWith('/'))
        return `/${pathname}`;
    return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
}
/** Prefix match, like the projects' existing proxies: `/` covers everything. */
export function matchesPath(pathname, prefixes) {
    const path = normalizePath(pathname);
    return prefixes.some((prefix) => {
        const normalized = normalizePath(prefix);
        if (normalized === '/')
            return true;
        return path === normalized || path.startsWith(`${normalized}/`);
    });
}
export function isProtectedPath(pathname, protectedPaths, publicPaths) {
    if (matchesPath(pathname, publicPaths))
        return false;
    return matchesPath(pathname, protectedPaths);
}
export function hasAccess(user, policy) {
    if (policy.kind === 'any-user')
        return true;
    return policy.userIds.includes(user.id);
}
//# sourceMappingURL=policy.js.map