// Route protection for a project's proxy/middleware. The caller keeps its own CSP logic and only asks
// this function for a decision; nothing here reads the Host header.
import { cookieNames, parseCookies, clearCookie, serializeCookie, authPolicy, hasAccess, isProtectedPath, sanitizeNextPath } from '../core/index.js';
import { refreshAccessToken } from './provider.js';
import { verifyJwt } from './jwt.js';
import { userFromClaims } from './routes.js';
const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
function secureCookies(config) {
    return new URL(config.appUrl).protocol === 'https:';
}
function cookieOptions(config) {
    return { secure: secureCookies(config), sameSite: 'Lax' };
}
export function buildLoginUrl(config, returnTo) {
    const safe = sanitizeNextPath(returnTo) ?? '/';
    return `${config.appUrl}/auth/login?returnTo=${encodeURIComponent(safe)}`;
}
async function verify(config, token, deps) {
    if (deps.verifyToken)
        return deps.verifyToken(token);
    const result = await verifyJwt(token, { issuerUrl: config.issuerUrl, clientId: config.clientId, fetch: deps.fetch });
    return result.valid ? result.claims : null;
}
export async function authProxy(request, config, deps = {}) {
    const url = new URL(request.url);
    if (!isProtectedPath(url.pathname, config.protectedPaths, config.publicPaths))
        return { type: 'next', cookies: [] };
    const names = cookieNames(secureCookies(config));
    const jar = parseCookies(request.headers.get('cookie'));
    const accessToken = jar[names.access];
    const refreshToken = jar[names.refresh];
    const cookies = [];
    let claims = accessToken ? await verify(config, accessToken, deps) : null;
    let currentAccess = accessToken;
    if (!claims && refreshToken) {
        try {
            const refreshed = await refreshAccessToken({
                issuerUrl: config.issuerUrl,
                clientId: config.clientId,
                clientSecret: config.clientSecret,
                refreshToken,
                fetch: deps.fetch,
            });
            const refreshedClaims = await verify(config, refreshed.idToken ?? refreshed.accessToken, deps);
            if (refreshedClaims) {
                claims = refreshedClaims;
                currentAccess = refreshed.accessToken;
                cookies.push(serializeCookie(names.access, refreshed.accessToken, { ...cookieOptions(config), maxAge: refreshed.expiresIn }));
                if (refreshed.refreshToken)
                    cookies.push(serializeCookie(names.refresh, refreshed.refreshToken, { ...cookieOptions(config), maxAge: REFRESH_MAX_AGE_SECONDS }));
            }
        }
        catch {
            claims = null;
        }
    }
    if (!claims) {
        return {
            type: 'redirect',
            location: buildLoginUrl(config, `${url.pathname}${url.search}`),
            cookies: [
                ...cookies,
                clearCookie(names.access, { ...cookieOptions(config), maxAge: 0 }),
                clearCookie(names.refresh, { ...cookieOptions(config), maxAge: 0 }),
            ],
        };
    }
    const user = userFromClaims(claims);
    if (!hasAccess(user, config.access)) {
        return { type: 'deny', status: 403, user, session: { user, expiresAt: claims.exp * 1000 }, cookies };
    }
    return { type: 'next', user, session: { user, expiresAt: claims.exp * 1000 }, cookies };
}
/** Server components and server actions call this again: defence in depth, like the existing layouts. */
export async function getSession(request, config, deps = {}) {
    const names = cookieNames(secureCookies(config));
    const token = parseCookies(request.headers.get('cookie'))[names.access];
    if (!token)
        return null;
    const claims = await verify(config, token, deps);
    if (!claims)
        return null;
    const user = userFromClaims(claims);
    if (!hasAccess(user, config.access))
        return null;
    return { user, expiresAt: claims.exp * 1000 };
}
export async function requireSession(request, config, deps = {}) {
    return getSession(request, config, deps);
}
export function misconfiguredResponse() {
    return { type: 'misconfigured', status: 503, cookies: [] };
}
/** Attach the Set-Cookie values from a proxy result to the response the app is about to return. */
export function applyAuthCookies(response, cookies) {
    if (cookies.length === 0)
        return response;
    const headers = new Headers(response.headers);
    for (const cookie of cookies)
        headers.append('Set-Cookie', cookie);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
export function proxyPolicy(config, nodeEnv) {
    return authPolicy({ configured: config !== null, nodeEnv });
}
//# sourceMappingURL=proxy.js.map