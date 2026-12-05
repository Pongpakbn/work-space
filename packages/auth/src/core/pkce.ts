// PKCE (RFC 7636) with S256 only. Supabase's OAuth 2.1 server requires PKCE for authorization code.
import { base64UrlEncode, randomBytes, sha256, utf8 } from './crypto.js';

export interface PkcePair {
  verifier: string;
  challenge: string;
  method: 'S256';
}

/** 32 random bytes -> 43 base64url characters, inside RFC 7636's 43..128 range. */
export function createCodeVerifier(): string {
  return base64UrlEncode(randomBytes(32));
}

export async function createCodeChallenge(verifier: string): Promise<string> {
  return base64UrlEncode(await sha256(utf8(verifier)));
}

export async function createPkcePair(): Promise<PkcePair> {
  const verifier = createCodeVerifier();
  return { verifier, challenge: await createCodeChallenge(verifier), method: 'S256' };
}

export function isValidCodeVerifier(verifier: string): boolean {
  return /^[A-Za-z0-9\-._~]{43,128}$/.test(verifier);
}
