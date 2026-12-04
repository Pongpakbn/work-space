// Real RS256 signing helpers shared by the JWT, route and proxy tests: no mocked verification.
import type { JwtClaims } from '../next/jwt.js';

export const ISSUER = 'https://identity.example.test';
export const CLIENT_ID = 'client-123';

export const encoder = new TextEncoder();

export function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function segment(value: unknown): string {
  return base64Url(encoder.encode(JSON.stringify(value)));
}

export interface KeyPair {
  privateKey: CryptoKey;
  jwk: JsonWebKey & { kid: string; alg: string };
}

export async function createKeyPair(kid = 'key-1'): Promise<KeyPair> {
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

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function makeClaims(overrides: Partial<JwtClaims> = {}): JwtClaims {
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

export async function sign(keys: KeyPair, claims: JwtClaims, header: Record<string, unknown> = {}): Promise<string> {
  const head = segment({ alg: 'RS256', typ: 'JWT', kid: keys.jwk.kid, ...header });
  const body = segment(claims);
  const signature = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, keys.privateKey, encoder.encode(`${head}.${body}`));
  return `${head}.${body}.${base64Url(new Uint8Array(signature))}`;
}

export function jwksResponse(keys: KeyPair[]): Response {
  return new Response(JSON.stringify({ keys: keys.map((key) => key.jwk) }), { status: 200, headers: { 'content-type': 'application/json' } });
}

