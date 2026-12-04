// Hub session cookies. The hub is the only place that holds a Supabase session; projects only ever
// receive short-lived OAuth access tokens for themselves.
import { clearCookie, parseCookies, serializeCookie } from '../core/cookies.js';
import { verifyJwt } from '../next/jwt.js';
export function hubCookieNames(secure = true) {
    const prefix = secure ? '__Host-' : '';
    return { access: `${prefix}wds-hub-at`, refresh: `${prefix}wds-hub-rt` };
}
function secure(config) {
    return new URL(config.siteUrl).protocol === 'https:';
}
export function createHubSessionCookies(config, session) {
    const names = hubCookieNames(secure(config));
    const options = { secure: secure(config), sameSite: 'Lax' };
    const cookies = [serializeCookie(names.access, session.accessToken, { ...options, maxAge: session.expiresIn })];
    if (session.refreshToken)
        cookies.push(serializeCookie(names.refresh, session.refreshToken, { ...options, maxAge: 30 * 24 * 60 * 60 }));
    return cookies;
}
export function clearHubSessionCookies(config) {
    const names = hubCookieNames(secure(config));
    const options = { secure: secure(config), sameSite: 'Lax', maxAge: 0 };
    return [clearCookie(names.access, options), clearCookie(names.refresh, options)];
}
export function readHubSessionCookies(request, config) {
    const names = hubCookieNames(secure(config));
    const jar = parseCookies(request.headers.get('cookie'));
    return { accessToken: jar[names.access], refreshToken: jar[names.refresh] };
}
/** Verify the hub's own session token. A hub session is a normal Supabase token, not an OAuth client token. */
export async function getHubSession(request, config, deps = {}) {
    const { accessToken, refreshToken } = readHubSessionCookies(request, config);
    if (!accessToken)
        return null;
    const result = await verifyJwt(accessToken, { issuerUrl: config.issuerUrl, clientId: '', fetch: deps.fetch });
    if (!result.valid)
        return null;
    const claims = result.claims;
    return {
        accessToken,
        refreshToken,
        expiresAt: claims.exp * 1000,
        user: {
            id: claims.sub,
            email: claims.email,
            username: typeof claims.user_metadata?.username === 'string' ? claims.user_metadata.username : undefined,
            displayName: typeof claims.user_metadata?.display_name === 'string' ? claims.user_metadata.display_name : undefined,
        },
    };
}
//# sourceMappingURL=session.js.map