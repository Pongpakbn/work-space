// State and nonce values: 32 random bytes, base64url, compared in constant time.
import { base64UrlEncode, randomBytes, timingSafeEqual } from './crypto.js';

export function createState(): string {
  return base64UrlEncode(randomBytes(32));
}

export function createNonce(): string {
  return base64UrlEncode(randomBytes(32));
}

export function statesMatch(expected: string | undefined, actual: string | null | undefined): boolean {
  if (!expected || !actual) return false;
  return timingSafeEqual(expected, actual);
}
