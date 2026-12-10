import { describe, expect, it } from 'vitest';
import { buildAllowList, decideConsent, findReturnProject } from './allow-list.js';

const clients = buildAllowList([
  { projectId: 'vaultessed', name: 'Vaultessed', clientId: 'c-1', redirectUris: ['https://vault.example.test/auth/callback'], returnOrigins: ['https://vault.example.test'] },
]);

describe('decideConsent', () => {
  it('approves a registered client with its exact redirect URI', () => {
    const decision = decideConsent({ clientId: 'c-1', redirectUri: 'https://vault.example.test/auth/callback', clients });
    expect(decision.approved).toBe(true);
  });

  it('refuses an unknown client', () => {
    expect(decideConsent({ clientId: 'nope', redirectUri: 'https://vault.example.test/auth/callback', clients })).toEqual({ approved: false, reason: 'unknown_client' });
  });

  it.each([
    'https://vault.example.test/auth/callback/extra',
    'https://evil.example.test/auth/callback',
    'http://vault.example.test/auth/callback',
    'https://vault.example.test.evil.test/auth/callback',
    'not a url',
    undefined,
  ])('refuses a redirect that is not registered: %s', (redirectUri) => {
    const decision = decideConsent({ clientId: 'c-1', redirectUri, clients });
    expect(decision.approved).toBe(false);
  });

  it('refuses a missing client id', () => {
    expect(decideConsent({ clientId: undefined, redirectUri: 'https://vault.example.test/auth/callback', clients }).approved).toBe(false);
  });
});

describe('findReturnProject', () => {
  it('matches only an exact registered origin and honours allowLocalhost', () => {
    expect(findReturnProject('https://vault.example.test', clients)?.projectId).toBe('vaultessed');
    expect(findReturnProject('https://vault.example.test.evil.test', clients)).toBeNull();
    expect(findReturnProject('javascript:alert(1)', clients)).toBeNull();
    const localClients = buildAllowList(
      [{ projectId: 'dev', name: 'Dev', clientId: 'c-dev', redirectUris: ['http://localhost:3000/auth/callback'], returnOrigins: ['http://localhost:3000'] }],
      { allowLocalhost: true },
    );
    expect(findReturnProject('http://localhost:3000', localClients)).toBeNull();
    expect(findReturnProject('http://localhost:3000', localClients, { allowLocalhost: true })?.projectId).toBe('dev');
  });
});

describe('decideRedirect (already-approved authorizations)', () => {
  it('approves a redirect URL whose path is registered, ignoring the code and state in the query', async () => {
    const { decideRedirect } = await import('./allow-list.js');
    const decision = decideRedirect({ redirectUrl: 'https://vault.example.test/auth/callback?code=abc&state=xyz', clients });
    expect(decision.approved).toBe(true);
  });

  it.each([
    'https://evil.example.test/auth/callback?code=abc',
    'https://vault.example.test/other?code=abc',
    'javascript:alert(1)',
    undefined,
  ])('refuses an unregistered redirect URL: %s', async (redirectUrl) => {
    const { decideRedirect } = await import('./allow-list.js');
    expect(decideRedirect({ redirectUrl, clients }).approved).toBe(false);
  });
});
