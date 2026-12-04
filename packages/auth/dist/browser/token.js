export function createTokenCache({ url = '/auth/token', fetch: fetchImpl = fetch, skewMs = 30_000 } = {}) {
    let cached = null;
    let inFlight = null;
    const load = async () => {
        try {
            const response = await fetchImpl(url, { headers: { 'x-wds-auth': '1' }, credentials: 'same-origin', cache: 'no-store' });
            if (!response.ok)
                return null;
            const body = (await response.json());
            if (!body.accessToken || typeof body.expiresAt !== 'number' || !body.user?.id)
                return null;
            cached = body;
            return body;
        }
        catch {
            return null;
        }
    };
    const fresh = () => cached !== null && cached.expiresAt - skewMs > Date.now();
    return {
        async getAccessToken() {
            if (fresh())
                return cached.accessToken;
            if (!inFlight)
                inFlight = load().finally(() => { inFlight = null; });
            const result = await inFlight;
            return result?.accessToken ?? null;
        },
        async getUser() {
            if (fresh())
                return cached.user;
            if (!inFlight)
                inFlight = load().finally(() => { inFlight = null; });
            const result = await inFlight;
            return result?.user ?? null;
        },
        clear() {
            cached = null;
        },
    };
}
/** A fetch that adds the current access token, for data reads against the identity project's REST API. */
export function createAuthorizedFetch(cache, fetchImpl = fetch) {
    return async (input, init = {}) => {
        const token = await cache.getAccessToken();
        const headers = new Headers(init.headers);
        if (token)
            headers.set('authorization', `Bearer ${token}`);
        return fetchImpl(input, { ...init, headers });
    };
}
/** POST, not a form: project CSPs set form-action 'self'. Returns the hub's signed-out URL on success. */
export async function signOut({ logoutUrl = '/auth/logout', fetch: fetchImpl = fetch, navigate } = {}) {
    try {
        const response = await fetchImpl(logoutUrl, { method: 'POST', credentials: 'same-origin', headers: { accept: 'application/json' } });
        if (!response.ok)
            return false;
        const body = (await response.json());
        if (!body.next)
            return false;
        (navigate ?? ((url) => window.location.assign(url)))(body.next);
        return true;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=token.js.map