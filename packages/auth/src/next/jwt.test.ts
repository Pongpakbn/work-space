import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearJwksCache, verifyJwt, type JwtClaims } from './jwt.js';

const ISSUER = 'https://identity.example.test';
const CLIENT_ID = 'client-123';

const encoder = new TextEncoder();

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function segment(value: unknown): string {
  return base64Url(encoder.encode(JSON.stringify(value)));
}

interface KeyPair {
  privateKey: CryptoKey;
  jwk: JsonWebKey & { kid: string; alg: string };
}

async function createKeyPair(kid = 'key-1'): Promise<KeyPair> {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const jwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & { kid: string; alg: string };
  jwk.kid = kid;
  jwk.alg = 'RS256';
  return { privateKey: pair.privateKey, jwk };
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function makeClaims(overrides: Partial<JwtClaims> = {}): JwtClaims {
  return {
    sub: 'user-1',
    email: 'user@example.test',
    exp: nowSeconds() + 600,
    iat: nowSeconds(),
    iss: `${ISSUER}/auth/v1`,
    aud: 'authenticated',
    client_id: CLIENT_ID,
    ...overrides,
  };
}

async function sign(keys: KeyPair, claims: JwtClaims, header: Record<string, unknown> = {}): Promise<string> {
  const head = segment({ alg: 'RS256', typ: 'JWT', kid: keys.jwk.kid, ...header });
  const body = segment(claims);
  const signature = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, keys.privateKey, encoder.encode(`${head}.${body}`));
  return `${head}.${body}.${base64Url(new Uint8Array(signature))}`;
}

function jwksResponse(keys: KeyPair[]): Response {
  return new Response(JSON.stringify({ keys: keys.map((key) => key.jwk) }), { status: 200, headers: { 'content-type': 'application/json' } });
}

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

  it('accepts an azp claim when client_id is absent', async () => {
    const claims = makeClaims({ client_id: undefined, azp: CLIENT_ID });
    const result = await verifyJwt(await sign(keys, claims), { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch });
    expect(result.valid).toBe(true);
  });

  it('rejects malformed tokens and unsupported algorithms before fetching', async () => {
    const options = { issuerUrl: ISSUER, clientId: CLIENT_ID, fetch: fetchMock as unknown as typeof fetch };
    expect(await verifyJwt('not-a-jwt', options)).toEqual({ valid: false, reason: 'malformed' });
    expect(await verifyJwt('a.b', options)).toEqual({ valid: false, reason: 'malformed' });
    const token = await sign(keys, makeClaims(), { alg: 'none' });
    expect(await verifyJwt(token, options)).toEqual({ valid: false, reason: 'algorithm' });
    expect(fetchMock).not.toHaveBeenCalled();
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
});
