import { describe, expect, it, vi } from 'vitest';
import { exchangeAuthorizationCode, fetchProviderUser, ProviderError, refreshAccessToken, revokeAllSessions } from './provider.js';

const ISSUER = 'https://identity.example.test';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('exchangeAuthorizationCode', () => {
  it('posts a form-encoded authorization_code grant with client basic auth', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({
      access_token: 'at',
      refresh_token: 'rt',
      id_token: 'idt',
      expires_in: 600,
      token_type: 'Bearer',
    }));
    const tokens = await exchangeAuthorizationCode({
      issuerUrl: ISSUER,
      clientId: 'client',
      clientSecret: 'secret',
      code: 'code-1',
      redirectUri: 'https://app.example/auth/callback',
      codeVerifier: 'verifier',
      fetch: fetchMock as unknown as typeof fetch,
    });

    expect(tokens).toEqual({ accessToken: 'at', refreshToken: 'rt', idToken: 'idt', expiresIn: 600, tokenType: 'Bearer' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${ISSUER}/auth/v1/oauth/token`);
    expect(init.method).toBe('POST');
    const body = init.body as URLSearchParams;
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('code-1');
    expect(body.get('redirect_uri')).toBe('https://app.example/auth/callback');
    expect(body.get('code_verifier')).toBe('verifier');
    expect((init.headers as Record<string, string>).authorization).toBe(`Basic ${btoa('client:secret')}`);
  });

  it('defaults expires_in to 600 when the provider omits it', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'at' }));
    const tokens = await exchangeAuthorizationCode({
      issuerUrl: ISSUER,
      clientId: 'c',
      clientSecret: 's',
      code: 'x',
      redirectUri: 'https://app.example/auth/callback',
      codeVerifier: 'v',
      fetch: fetchMock as unknown as typeof fetch,
    });
    expect(tokens.expiresIn).toBe(600);
    expect(tokens.tokenType).toBe('Bearer');
  });

  it('throws ProviderError with the provider code and never echoes the body', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: 'invalid_grant', error_description: 'secret detail' }, 400));
    const error = await exchangeAuthorizationCode({
      issuerUrl: ISSUER,
      clientId: 'c',
      clientSecret: 's',
      code: 'x',
      redirectUri: 'https://app.example/auth/callback',
      codeVerifier: 'v',
      fetch: fetchMock as unknown as typeof fetch,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ProviderError);
    expect((error as ProviderError).status).toBe(400);
    expect((error as ProviderError).code).toBe('invalid_grant');
    expect((error as ProviderError).message).not.toContain('secret detail');
  });

  it('rejects a success response without an access token', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ token_type: 'Bearer' }));
    const error = await exchangeAuthorizationCode({
      issuerUrl: ISSUER,
      clientId: 'c',
      clientSecret: 's',
      code: 'x',
      redirectUri: 'https://app.example/auth/callback',
      codeVerifier: 'v',
      fetch: fetchMock as unknown as typeof fetch,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect((error as ProviderError).status).toBe(502);
  });
});

describe('refreshAccessToken', () => {
  it('posts a refresh_token grant and returns the rotated pair', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'at2', refresh_token: 'rt2', expires_in: 600 }));
    const tokens = await refreshAccessToken({
      issuerUrl: ISSUER,
      clientId: 'c',
      clientSecret: 's',
      refreshToken: 'rt1',
      fetch: fetchMock as unknown as typeof fetch,
    });
    expect(tokens.accessToken).toBe('at2');
    expect(tokens.refreshToken).toBe('rt2');
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.body as URLSearchParams).get('grant_type')).toBe('refresh_token');
    expect((init.body as URLSearchParams).get('refresh_token')).toBe('rt1');
  });
});

describe('revokeAllSessions', () => {
  it('posts a global logout with the user access token', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    expect(await revokeAllSessions({ issuerUrl: ISSUER, accessToken: 'at', fetch: fetchMock as unknown as typeof fetch })).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${ISSUER}/auth/v1/logout?scope=global`);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer at');
  });

  it('returns false when the request fails', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('offline');
    });
    expect(await revokeAllSessions({ issuerUrl: ISSUER, accessToken: 'at', fetch: fetchMock as unknown as typeof fetch })).toBe(false);
  });
});

describe('fetchProviderUser', () => {
  it('reads the user id and email from the provider', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ id: 'user-1', email: 'u@example.test' }));
    const user = await fetchProviderUser({ issuerUrl: ISSUER, publishableKey: 'pk', accessToken: 'at', fetch: fetchMock as unknown as typeof fetch });
    expect(user).toEqual({ id: 'user-1', email: 'u@example.test' });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).apikey).toBe('pk');
  });

  it('returns null for a rejected or malformed response', async () => {
    const rejected = vi.fn(async () => new Response('no', { status: 401 }));
    expect(await fetchProviderUser({ issuerUrl: ISSUER, publishableKey: 'pk', accessToken: 'at', fetch: rejected as unknown as typeof fetch })).toBeNull();
    const malformed = vi.fn(async () => jsonResponse({ email: 'u@example.test' }));
    expect(await fetchProviderUser({ issuerUrl: ISSUER, publishableKey: 'pk', accessToken: 'at', fetch: malformed as unknown as typeof fetch })).toBeNull();
  });
});

