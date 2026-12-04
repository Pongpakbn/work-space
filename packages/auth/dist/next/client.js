export function createAuthedFetch({ baseUrl, accessToken, apikey, fetch: fetchImpl = fetch }) {
    return async (path, init = {}) => {
        const headers = new Headers(init.headers);
        headers.set('authorization', `Bearer ${accessToken}`);
        if (apikey)
            headers.set('apikey', apikey);
        headers.set('accept', 'application/json');
        return fetchImpl(`${baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`, { ...init, headers });
    };
}
//# sourceMappingURL=client.js.map