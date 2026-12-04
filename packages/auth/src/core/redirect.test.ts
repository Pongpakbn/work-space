import { describe, expect, it } from 'vitest';
import { matchRedirectUri, matchReturnOrigin, normalizeRedirectUri, sanitizeNextPath, isSameOrigin } from './redirect.js';

const PROJECT = 'https://vaultessed.vercel.app/auth/callback';

describe('sanitizeNextPath', () => {
  it.each(['/', '/a', '/a?b=1', '/projects/x?y=1#z', '/a%20b', '/settings/security'])('accepts %s', (value) => {
    expect(sanitizeNextPath(value)).toBe(value);
  });

  it.each([
    ['protocol-relative', '//evil.com'],
    ['absolute https', 'https://evil.com'],
    ['absolute http', 'http://evil.com'],
    ['backslash', '/\\evil.com'],
    ['encoded backslash', '/%5cevil.com'],
    ['encoded backslash upper', '/%5Cevil.com'],
    ['encoded protocol-relative', '/%2f%2fevil.com'],
    ['double encoded protocol-relative', '/%252f%252fevil.com'],
    ['dot-segment protocol-relative', '/..//evil.com'],
    ['encoded dot segments', '/%2e%2e//evil.com'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['data scheme', 'data:text/html,<script>'],
    ['tab inside', '/a\tb'],
    ['newline inside', '/a\nb'],
    ['null byte', '/a\u0000b'],
    ['encoded null', '/a%00b'],
    ['empty', ''],
    ['whitespace', '   '],
    ['scheme-looking path', '/javascript:alert(1)'],
    ['not a string', null],
    ['number', 42],
    ['over 2048 characters', `/${'a'.repeat(2048)}`],
  ])('rejects %s', (_name, value) => {
    expect(sanitizeNextPath(value)).toBeNull();
  });

  it('keeps a deep link with a query string intact', () => {
    expect(sanitizeNextPath('/expenses?month=2026-12&tag=a%20b')).toBe('/expenses?month=2026-12&tag=a%20b');
  });
});

describe('normalizeRedirectUri', () => {
  it('normalises scheme and host case', () => {
    expect(normalizeRedirectUri('HTTPS://Vaultessed.Vercel.App/auth/callback')).toBe(PROJECT);
  });

  it('rejects query, fragment and userinfo', () => {
    expect(normalizeRedirectUri(`${PROJECT}?x=1`)).toBeNull();
    expect(normalizeRedirectUri(`${PROJECT}#x`)).toBeNull();
    expect(normalizeRedirectUri('https://a@evil.com/auth/callback')).toBeNull();
    expect(normalizeRedirectUri('https://user:pass@vaultessed.vercel.app/auth/callback')).toBeNull();
  });

  it('rejects non-http schemes and malformed values', () => {
    expect(normalizeRedirectUri('javascript:alert(1)')).toBeNull();
    expect(normalizeRedirectUri('/auth/callback')).toBeNull();
    expect(normalizeRedirectUri('not a url')).toBeNull();
  });

  it('allows http localhost only when explicitly enabled', () => {
    expect(normalizeRedirectUri('http://localhost:3000/auth/callback')).toBeNull();
    expect(normalizeRedirectUri('http://localhost:3000/auth/callback', { allowLocalhost: true })).toBe('http://localhost:3000/auth/callback');
    expect(normalizeRedirectUri('http://evil.com/auth/callback', { allowLocalhost: true })).toBeNull();
  });
});

describe('matchRedirectUri', () => {
  const registered = [PROJECT, 'https://riphsa.vercel.app/auth/callback'];

  it('accepts the exact registered URI', () => {
    expect(matchRedirectUri(PROJECT, registered)).toBe(true);
    expect(matchRedirectUri('https://riphsa.vercel.app/auth/callback', registered)).toBe(true);
  });

  it.each([
    ['extra path', `${PROJECT}/extra`],
    ['trailing slash difference', `${PROJECT}/`],
    ['different port', 'https://vaultessed.vercel.app:444/auth/callback'],
    ['http instead of https', 'http://vaultessed.vercel.app/auth/callback'],
    ['lookalike suffix', 'https://vaultessed.vercel.app.evil.com/auth/callback'],
    ['lookalike prefix', 'https://evilvaultessed.vercel.app/auth/callback'],
    ['subdomain trick', 'https://a.vaultessed.vercel.app/auth/callback'],
    ['userinfo trick', 'https://vaultessed.vercel.app@evil.com/auth/callback'],
    ['query string', `${PROJECT}?next=evil`],
    ['fragment', `${PROJECT}#evil`],
    ['unregistered host', 'https://clovork.vercel.app/auth/callback'],
    ['punycode lookalike', 'https://vaultessed.vercel.apр/auth/callback'],
  ])('rejects %s', (_name, candidate) => {
    expect(matchRedirectUri(candidate, registered)).toBe(false);
  });

  it('rejects an unregistered client (empty list)', () => {
    expect(matchRedirectUri(PROJECT, [])).toBe(false);
  });
});

describe('matchReturnOrigin', () => {
  const origins = ['https://vaultessed.vercel.app', 'https://riphsa.vercel.app'];

  it('accepts an exact origin', () => {
    expect(matchReturnOrigin('https://vaultessed.vercel.app', origins)).toBe(true);
    expect(matchReturnOrigin('https://vaultessed.vercel.app/', origins)).toBe(true);
  });

  it.each([
    ['suffix domain', 'https://vaultessed.vercel.app.evil.com'],
    ['prefix domain', 'https://evilvaultessed.vercel.app'],
    ['subdomain', 'https://x.vaultessed.vercel.app'],
    ['path', 'https://vaultessed.vercel.app/projects'],
    ['query', 'https://vaultessed.vercel.app/?x=1'],
    ['http', 'http://vaultessed.vercel.app'],
    ['userinfo', 'https://vaultessed.vercel.app@evil.com'],
    ['unknown origin', 'https://clovork.vercel.app'],
    ['not a url', 'vaultessed.vercel.app'],
  ])('rejects %s', (_name, candidate) => {
    expect(matchReturnOrigin(candidate, origins)).toBe(false);
  });
});

describe('isSameOrigin', () => {
  it('requires a matching Origin and request URL', () => {
    expect(isSameOrigin('https://vaultessed.vercel.app/auth/logout', 'https://vaultessed.vercel.app', 'https://vaultessed.vercel.app')).toBe(true);
    expect(isSameOrigin('https://vaultessed.vercel.app/auth/logout', 'https://evil.com', 'https://vaultessed.vercel.app')).toBe(false);
    expect(isSameOrigin('https://vaultessed.vercel.app/auth/logout', null, 'https://vaultessed.vercel.app')).toBe(false);
  });
});
