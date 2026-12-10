import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearJwksCache, verifyJwt } from './jwt.js';
import { CLIENT_ID, ISSUER, createKeyPair, jwksResponse, makeClaims, nowSeconds, segment, sign, type KeyPair } from '../test/jwt-fixtures.js';

describe('verifyJwt', () => {
  let keys: KeyPair;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    clearJwksCache();
    keys = await createKeyPair();
    fetchMock = vi.fn(async () => jwksResponse([keys]));
  });

  it('accepts a signed token and returns its claims', async () => {
    const token = await sign(keys, makeClaims());
    const result = await verifyJwt(token, { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch });
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.claims.sub).toBe('user-1');
  });

  it('fetches the JWKS once and reuses it for later tokens', async () => {
    const token = await sign(keys, makeClaims());
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    expect((await verifyJwt(token, options)).valid).toBe(true);
    expect((await verifyJwt(token, options)).valid).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects an expired token beyond the clock skew', async () => {
    const token = await sign(keys, makeClaims({ exp: nowSeconds() - 120 }));
    const result = await verifyJwt(token, { issuerUrl: ISSUER, clientId: CLIENT_ID, clockSkewSeconds: 60, fetch: fetchMock as unknown as typeof fetch });
    expect(result).toEqual({ valid: false, reason: 'expired' });
  });

  it('accepts a token inside the clock skew window', async () => {
    const token = await sign(keys, makeClaims({ exp: nowSeconds() - 20 }));
    const result = await verifyJwt(token, { issuerUrl: ISSUER, clientId: CLIENT_ID, clockSkewSeconds: 60, fetch: fetchMock as unknown as typeof fetch });
    expect(result.valid).toBe(true);
  });

  it('rejects the wrong issuer, audience, client and nonce', async () => {
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    expect(await verifyJwt(await sign(keys, makeClaims({ iss: 'https://evil.test/auth/v1' })), options)).toEqual({ valid: false, reason: 'issuer' });
    expect(await verifyJwt(await sign(keys, makeClaims({ aud: 'other' })), options)).toEqual({ valid: false, reason: 'audience' });
    expect(await verifyJwt(await sign(keys, makeClaims({ client_id: 'other' })), options)).toEqual({ valid: false, reason: 'client' });
    expect(await verifyJwt(await sign(keys, makeClaims({ nonce: 'a' })), { ...options, nonce: 'b' })).toEqual({ valid: false, reason: 'nonce' });
    expect(await verifyJwt(await sign(keys, makeClaims({ sub: '' })), options)).toEqual({ valid: false, reason: 'subject' });
  });

  it('requires client_id to equal the project client and ignores azp', async () => {
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    expect(await verifyJwt(await sign(keys, makeClaims({ client_id: undefined, azp: CLIENT_ID })), options)).toEqual({ valid: false, reason: 'client' });
    expect(await verifyJwt(await sign(keys, makeClaims({ client_id: undefined })), options)).toEqual({ valid: false, reason: 'client' });
  });

  it('for the hub (clientId null) rejects any OAuth client token and accepts a plain session token', async () => {
    const options = { issuerUrl: ISSUER, clientId: null, fetch: fetchMock as unknown as typeof fetch };
    expect(await verifyJwt(await sign(keys, makeClaims()), options)).toEqual({ valid: false, reason: 'client' });
    expect((await verifyJwt(await sign(keys, makeClaims({ client_id: undefined })), options)).valid).toBe(true);
  });

  it('verifies an ID token separately: audience is the client id and the nonce must match', async () => {
    const options = { issuerUrl: ISSUER, audience: CLIENT_ID, nonce: 'n-1', fetch: fetchMock as unknown as typeof fetch };
    const id = makeClaims({ aud: CLIENT_ID, client_id: undefined, nonce: 'n-1' });
    expect((await verifyJwt(await sign(keys, id), options)).valid).toBe(true);
    expect(await verifyJwt(await sign(keys, { ...id, nonce: 'other' }), options)).toEqual({ valid: false, reason: 'nonce' });
    expect(await verifyJwt(await sign(keys, { ...id, aud: 'authenticated' }), options)).toEqual({ valid: false, reason: 'audience' });
  });

  it('rejects malformed tokens, bad base64 signatures, non-object payloads and unsupported algorithms', async () => {
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    expect(await verifyJwt('not-a-jwt', options)).toEqual({ valid: false, reason: 'malformed' });
    expect(await verifyJwt('a.b', options)).toEqual({ valid: false, reason: 'malformed' });
    expect(await verifyJwt(`${segment([1, 2])}.${segment(makeClaims())}.sig`, options)).toEqual({ valid: false, reason: 'malformed' });
    expect(await verifyJwt(`${segment({ alg: 'RS256', kid: 'k1' })}.${segment(123)}.sig`, options)).toEqual({ valid: false, reason: 'malformed' });
    const token = await sign(keys, makeClaims(), { alg: 'none' });
    expect(await verifyJwt(token, options)).toEqual({ valid: false, reason: 'algorithm' });
    expect(fetchMock).not.toHaveBeenCalled();

    // Valid header + payload with invalid base64 signature must return malformed, not throw.
    const validToken = await sign(keys, makeClaims());
    const [head, payload] = validToken.split('.');
    expect(await verifyJwt(`${head}.${payload}.!!!`, options)).toEqual({ valid: false, reason: 'malformed' });
    expect(await verifyJwt(`${head}.${payload}.a`, options)).toEqual({ valid: false, reason: 'malformed' });

    // Non-string sub claim is rejected.
    expect(await verifyJwt(await sign(keys, makeClaims({ sub: 123 as unknown as string })), options)).toEqual({ valid: false, reason: 'subject' });
  });

  it('rejects a tampered payload and an unknown key id', async () => {
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    const token = await sign(keys, makeClaims());
    const [head, , signature] = token.split('.');
    const tampered = `${head}.${segment(makeClaims({ sub: 'attacker' }))}.${signature}`;
    expect(await verifyJwt(tampered, options)).toEqual({ valid: false, reason: 'signature' });

    const unknown = await sign(keys, makeClaims(), { kid: 'other-key' });
    expect(await verifyJwt(unknown, options)).toEqual({ valid: false, reason: 'unknown_key' });
  });

  it('returns jwks_unavailable when the key set cannot be fetched', async () => {
    const failing = vi.fn(async () => new Response('nope', { status: 500 }));
    const token = await sign(keys, makeClaims());
    const result = await verifyJwt(token, { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: failing as unknown as typeof fetch });
    expect(result).toEqual({ valid: false, reason: 'jwks_unavailable' });
  });

  it('backs off after a JWKS failure instead of hammering the provider, then recovers', async () => {
    vi.useFakeTimers();
    try {
      const failing = vi.fn(async () => new Response('down', { status: 503 }));
      const token = await sign(keys, makeClaims());
      const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: failing as unknown as typeof fetch };
      expect((await verifyJwt(token, options)).valid).toBe(false);
      expect((await verifyJwt(token, options)).valid).toBe(false);
      expect(failing).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(61_000);
      const healthy = vi.fn(async () => jwksResponse([keys]));
      expect((await verifyJwt(token, { ...options, fetch: healthy as unknown as typeof fetch })).valid).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps verifying with the cached (stale) keys when a refresh fails', async () => {
    vi.useFakeTimers();
    try {
      const token = await sign(keys, makeClaims({ exp: nowSeconds() + 7200 }));
      const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
      expect((await verifyJwt(token, options)).valid).toBe(true);
      vi.advanceTimersByTime(11 * 60 * 1000);
      const failing = vi.fn(async () => new Response('down', { status: 500 }));
      expect((await verifyJwt(token, { ...options, fetch: failing as unknown as typeof fetch })).valid).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
