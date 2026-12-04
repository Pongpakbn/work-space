// Local JWT verification against the identity provider's JWKS. No network call on the hot path: keys are
// cached, and only an unknown `kid` triggers a refetch (with a small floor between refetches).
import { base64UrlDecode } from '../core/crypto.js';
const keyCache = new Map();
const JWKS_TTL_MS = 10 * 60 * 1000;
const JWKS_MIN_REFETCH_MS = 30 * 1000;
function decodeSegment(segment) {
    try {
        return JSON.parse(new TextDecoder().decode(base64UrlDecode(segment)));
    }
    catch {
        return null;
    }
}
async function importKey(jwk) {
    try {
        if (jwk.kty === 'RSA' && (jwk.alg === 'RS256' || !jwk.alg)) {
            const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
            return { key, alg: 'RS256' };
        }
        if (jwk.kty === 'EC' && jwk.crv === 'P-256') {
            const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
            return { key, alg: 'ES256' };
        }
    }
    catch {
        return null;
    }
    return null;
}
async function loadKeys(issuerUrl, fetchImpl, force) {
    const cached = keyCache.get(issuerUrl);
    const now = Date.now();
    if (cached && (!force || now - cached.fetchedAt < JWKS_MIN_REFETCH_MS))
        return cached.keys;
    const response = await fetchImpl(`${issuerUrl.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`, { headers: { accept: 'application/json' } });
    if (!response.ok)
        throw new Error(`JWKS request failed (${response.status})`);
    const body = (await response.json());
    const keys = new Map();
    for (const jwk of body.keys ?? []) {
        if (!jwk.kid)
            continue;
        const imported = await importKey(jwk);
        if (imported)
            keys.set(jwk.kid, imported);
    }
    keyCache.set(issuerUrl, { keys, fetchedAt: now });
    return keys;
}
export async function verifyJwt(token, options) {
    const parts = token.split('.');
    if (parts.length !== 3)
        return { valid: false, reason: 'malformed' };
    const header = decodeSegment(parts[0]);
    const claims = decodeSegment(parts[1]);
    if (!header || !claims)
        return { valid: false, reason: 'malformed' };
    if (header.alg !== 'RS256' && header.alg !== 'ES256')
        return { valid: false, reason: 'algorithm' };
    const fetchImpl = options.fetch ?? fetch;
    let keys;
    try {
        keys = await loadKeys(options.issuerUrl, fetchImpl, false);
        if (header.kid && !keys.has(header.kid))
            keys = await loadKeys(options.issuerUrl, fetchImpl, true);
    }
    catch {
        return { valid: false, reason: 'jwks_unavailable' };
    }
    const cached = header.kid ? keys.get(header.kid) : undefined;
    if (!cached)
        return { valid: false, reason: 'unknown_key' };
    if (cached.alg !== header.alg)
        return { valid: false, reason: 'algorithm' };
    const algorithm = header.alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' };
    const signature = base64UrlDecode(parts[2]);
    let verified = false;
    try {
        verified = await crypto.subtle.verify(algorithm, cached.key, signature, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    }
    catch {
        return { valid: false, reason: 'signature' };
    }
    if (!verified)
        return { valid: false, reason: 'signature' };
    const now = Math.floor(Date.now() / 1000);
    const skew = options.clockSkewSeconds ?? 60;
    if (typeof claims.exp !== 'number' || claims.exp + skew < now)
        return { valid: false, reason: 'expired' };
    const expectedIssuer = `${options.issuerUrl.replace(/\/$/, '')}/auth/v1`;
    if (claims.iss !== expectedIssuer)
        return { valid: false, reason: 'issuer' };
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audience.includes('authenticated'))
        return { valid: false, reason: 'audience' };
    const clientId = claims.client_id ?? claims.azp;
    if (clientId && clientId !== options.clientId)
        return { valid: false, reason: 'client' };
    if (options.nonce && claims.nonce !== options.nonce)
        return { valid: false, reason: 'nonce' };
    if (!claims.sub)
        return { valid: false, reason: 'subject' };
    return { valid: true, claims };
}
/** Test hook: clear the in-process JWKS cache. */
export function clearJwksCache() {
    keyCache.clear();
}
//# sourceMappingURL=jwt.js.map