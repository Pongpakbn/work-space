import { describe, expect, it } from 'vitest';
import { createCodeChallenge, createCodeVerifier, createPkcePair, isValidCodeVerifier } from './pkce.js';
import { createNonce, createState, statesMatch } from './state.js';
import { timingSafeEqual } from './crypto.js';

describe('PKCE', () => {
  it('matches the RFC 7636 S256 test vector', async () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    expect(await createCodeChallenge(verifier)).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('creates a verifier in the 43..128 character range with the allowed charset', () => {
    for (let i = 0; i < 100; i += 1) {
      const verifier = createCodeVerifier();
      expect(verifier.length).toBeGreaterThanOrEqual(43);
      expect(verifier.length).toBeLessThanOrEqual(128);
      expect(isValidCodeVerifier(verifier)).toBe(true);
    }
  });

  it('creates a unique verifier each time', () => {
    const values = new Set(Array.from({ length: 1000 }, () => createCodeVerifier()));
    expect(values.size).toBe(1000);
  });

  it('uses S256', async () => {
    const pair = await createPkcePair();
    expect(pair.method).toBe('S256');
    expect(await createCodeChallenge(pair.verifier)).toBe(pair.challenge);
  });
});

describe('state and nonce', () => {
  it('are 32 random bytes, base64url', () => {
    const state = createState();
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(createNonce()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('are unique across 10,000 calls', () => {
    const values = new Set(Array.from({ length: 10_000 }, () => createState()));
    expect(values.size).toBe(10_000);
  });

  it('compares in constant time and rejects missing values', () => {
    expect(statesMatch('abc', 'abc')).toBe(true);
    expect(statesMatch('abc', 'abd')).toBe(false);
    expect(statesMatch('abc', '')).toBe(false);
    expect(statesMatch(undefined, 'abc')).toBe(false);
    expect(timingSafeEqual('', '')).toBe(true);
  });
});
