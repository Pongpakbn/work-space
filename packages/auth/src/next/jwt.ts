// Local JWT verification against the identity provider's JWKS. No network call on the hot path: keys are
// cached, and only an unknown `kid` triggers a refetch (with a small floor between refetches).
import { base64UrlDecode } from '../core/crypto.js';

export interface JwtClaims {
  sub: string;
  email?: string;
  exp: number;
  iat?: number;
  iss?: string;
  aud?: string | string[];
  client_id?: string;
  azp?: string;
  nonce?: string;
  user_metadata?: Record<string, unknown>;
}

export interface JwtVerifyOptions {
  issuerUrl: string;
  /**
   * Which OAuth client the token must belong to (its `client_id` claim; `azp` is never accepted).
   * A string: a project access token, `client_id` must equal it. `null`: a hub session token, `client_id`
   * must be absent. Omitted: not checked; use only for an ID token together with `audience`.
   */
  clientId?: string | null;
  /** Expected `aud`. Access tokens use the default `authenticated`; an ID token's audience is the client id. */
  audience?: string;
  /** ID token nonce to match, when the token came from an authorization code exchange. */
  nonce?: string;
  /** Clock skew allowance in seconds. */
  clockSkewSeconds?: number;
  fetch?: typeof fetch;
}

export type JwtVerifyResult = { valid: true; claims: JwtClaims } | { valid: false; reason: string };

interface Jwk extends JsonWebKey {
  kid?: string;
  alg?: string;
}

interface CachedKey {
  key: CryptoKey;
  alg: string;
}

const keyCache = new Map<string, { keys: Map<string, CachedKey>; fetchedAt: number }>();
// After a failed fetch, do not call the provider again until the backoff ends (1 s, doubling, capped at 60 s).
const failures = new Map<string, { until: number; count: number }>();
const JWKS_TTL_MS = 10 * 60 * 1000;
const JWKS_MIN_REFETCH_MS = 30 * 1000;
const JWKS_BACKOFF_BASE_MS = 1000;
const JWKS_BACKOFF_MAX_MS = 60 * 1000;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeSegment<T>(segment: string): T | null {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(base64UrlDecode(segment)));
    return isPlainObject(parsed) ? (parsed as T) : null;
  } catch {
    return null;
  }
}

async function importKey(jwk: Jwk): Promise<CachedKey | null> {
  try {
    if (jwk.kty === 'RSA' && (jwk.alg === 'RS256' || !jwk.alg)) {
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      return { key, alg: 'RS256' };
    }
    if (jwk.kty === 'EC' && jwk.crv === 'P-256') {
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return { key, alg: 'ES256' };
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchKeys(issuerUrl: string, fetchImpl: typeof fetch): Promise<Map<string, CachedKey>> {
  const response = await fetchImpl(`${issuerUrl.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`JWKS request failed (${response.status})`);
  const body = (await response.json()) as { keys?: Jwk[] };
  const keys = new Map<string, CachedKey>();
  for (const jwk of body.keys ?? []) {
    if (!jwk.kid) continue;
    const imported = await importKey(jwk);
    if (imported) keys.set(jwk.kid, imported);
  }
  return keys;
}

/**
 * Keys are cached for 10 minutes and refetched early only for an unknown `kid` (at most every 30 s). A failed
 * refetch falls back to the stale keys, so a short outage does not log anyone out; with no keys at all it
 * throws, and the failure is remembered so the provider is not hit on every request.
 */
async function loadKeys(issuerUrl: string, fetchImpl: typeof fetch, force: boolean): Promise<Map<string, CachedKey>> {
  const cached = keyCache.get(issuerUrl);
  const now = Date.now();
  const fresh = cached && now - cached.fetchedAt < JWKS_TTL_MS;
  if (cached && fresh && (!force || now - cached.fetchedAt < JWKS_MIN_REFETCH_MS)) return cached.keys;
  const failure = failures.get(issuerUrl);
  if (failure && now < failure.until) {
    if (cached) return cached.keys;
    throw new Error('JWKS unavailable (backing off)');
  }
  try {
    const keys = await fetchKeys(issuerUrl, fetchImpl);
    keyCache.set(issuerUrl, { keys, fetchedAt: now });
    failures.delete(issuerUrl);
    return keys;
  } catch (error) {
    const count = (failure?.count ?? 0) + 1;
    failures.set(issuerUrl, { count, until: now + Math.min(JWKS_BACKOFF_MAX_MS, JWKS_BACKOFF_BASE_MS * 2 ** (count - 1)) });
    if (cached) return cached.keys;
    throw error;
  }
}

export async function verifyJwt(token: string, options: JwtVerifyOptions): Promise<JwtVerifyResult> {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed' };
  const header = decodeSegment<{ alg?: string; kid?: string; typ?: string }>(parts[0]);
  const claims = decodeSegment<JwtClaims>(parts[1]);
  if (!header || !claims) return { valid: false, reason: 'malformed' };
  if (header.alg !== 'RS256' && header.alg !== 'ES256') return { valid: false, reason: 'algorithm' };

  const fetchImpl = options.fetch ?? fetch;
  let keys: Map<string, CachedKey>;
  try {
    keys = await loadKeys(options.issuerUrl, fetchImpl, false);
    if (header.kid && !keys.has(header.kid)) keys = await loadKeys(options.issuerUrl, fetchImpl, true);
  } catch {
    return { valid: false, reason: 'jwks_unavailable' };
  }
  const cached = header.kid ? keys.get(header.kid) : undefined;
  if (!cached) return { valid: false, reason: 'unknown_key' };
  if (cached.alg !== header.alg) return { valid: false, reason: 'algorithm' };

  const algorithm = header.alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' };
  let signature: Uint8Array;
  try {
    signature = base64UrlDecode(parts[2]);
  } catch {
    return { valid: false, reason: 'malformed' };
  }
  let verified = false;
  try {
    verified = await crypto.subtle.verify(algorithm, cached.key, signature as BufferSource, new TextEncoder().encode(`${parts[0]}.${parts[1]}`) as BufferSource);
  } catch {
    return { valid: false, reason: 'signature' };
  }
  if (!verified) return { valid: false, reason: 'signature' };

  const now = Math.floor(Date.now() / 1000);
  const skew = options.clockSkewSeconds ?? 60;
  if (typeof claims.exp !== 'number' || claims.exp + skew < now) return { valid: false, reason: 'expired' };
  const expectedIssuer = `${options.issuerUrl.replace(/\/$/, '')}/auth/v1`;
  if (claims.iss !== expectedIssuer) return { valid: false, reason: 'issuer' };
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(options.audience ?? 'authenticated')) return { valid: false, reason: 'audience' };
  if (options.clientId === null && claims.client_id) return { valid: false, reason: 'client' };
  if (typeof options.clientId === 'string' && claims.client_id !== options.clientId) return { valid: false, reason: 'client' };
  if (options.nonce && claims.nonce !== options.nonce) return { valid: false, reason: 'nonce' };
  if (typeof claims.sub !== 'string' || claims.sub.length === 0) return { valid: false, reason: 'subject' };
  return { valid: true, claims };
}

/** Test hook: clear the in-process JWKS cache. */
export function clearJwksCache(): void {
  keyCache.clear();
  failures.clear();
}
