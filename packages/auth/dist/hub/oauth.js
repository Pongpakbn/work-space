function base(config) {
    return config.issuerUrl.replace(/\/$/, '');
}
function headers(config, accessToken) {
    return new Headers({
        apikey: config.publishableKey,
        authorization: `Bearer ${accessToken}`,
        accept: 'application/json',
    });
}
/** Read the pending authorization so the hub can validate its client and redirect URI. */
export async function getAuthorizationDetails(input) {
    const fetchImpl = input.fetch ?? fetch;
    try {
        const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}`, {
            headers: headers(input.config, input.accessToken),
        });
        if (!response.ok)
            return null;
        const body = (await response.json());
        const authorizationId = body.authorization_id ?? input.authorizationId;
        if (typeof body.redirect_url === 'string')
            return { kind: 'approved', authorizationId, redirectUrl: body.redirect_url };
        if (!body.client?.id || !body.redirect_uri)
            return null;
        return { kind: 'pending', authorizationId, clientId: body.client.id, redirectUri: body.redirect_uri, scope: body.scope };
    }
    catch {
        return null;
    }
}
/** Approve a validated authorization; the provider returns the exact callback URL to redirect to. */
export async function approveAuthorization(input) {
    const fetchImpl = input.fetch ?? fetch;
    try {
        const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}/consent`, {
            method: 'POST',
            headers: new Headers({ ...Object.fromEntries(headers(input.config, input.accessToken)), 'content-type': 'application/json' }),
            body: JSON.stringify({ action: 'approve' }),
        });
        if (!response.ok)
            return null;
        const body = (await response.json());
        return typeof body.redirect_url === 'string' ? body.redirect_url : null;
    }
    catch {
        return null;
    }
}
export async function denyAuthorization(input) {
    const fetchImpl = input.fetch ?? fetch;
    try {
        const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}/consent`, {
            method: 'POST',
            headers: new Headers({ ...Object.fromEntries(headers(input.config, input.accessToken)), 'content-type': 'application/json' }),
            body: JSON.stringify({ action: 'deny' }),
        });
        return response.ok;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=oauth.js.map