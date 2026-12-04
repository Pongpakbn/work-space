import { describe, expect, it, vi } from 'vitest';
import { approveAuthorization, denyAuthorization, getAuthorizationDetails } from './oauth.js';
import type { HubAuthConfig } from '../config/index.js';

const config = { issuerUrl: 'https://id.example.test', siteUrl: 'https://hub.example.test', publishableKey: 'pub', serviceRoleKey: '', configured: true } as unknown as HubAuthConfig;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const asFetch = (fn: unknown) => fn as typeof fetch;

describe('getAuthorizationDetails', () => {
  it('reads a pending authorization in the shape GoTrue returns', async () => {
    const fetchMock = vi.fn(async () => json({ authorization_id: 'a1', redirect_uri: 'https://app.example.test/auth/callback', client: { id: 'c-1', name: 'App' }, scope: 'openid' }));
    const details = await getAuthorizationDetails({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(fetchMock) });
    expect(details).toEqual({ kind: 'pending', authorizationId: 'a1', clientId: 'c-1', redirectUri: 'https://app.example.test/auth/callback', scope: 'openid' });
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe('https://id.example.test/auth/v1/oauth/authorizations/a1');
  });

  it('returns the redirect URL when the user already approved this client', async () => {
    const fetchMock = vi.fn(async () => json({ redirect_url: 'https://app.example.test/auth/callback?code=x&state=s' }));
    const details = await getAuthorizationDetails({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(fetchMock) });
    expect(details).toEqual({ kind: 'approved', authorizationId: 'a1', redirectUrl: 'https://app.example.test/auth/callback?code=x&state=s' });
  });

  it('returns null for a failed, malformed or unreachable response', async () => {
    expect(await getAuthorizationDetails({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(async () => json({}, 404)) })).toBeNull();
    expect(await getAuthorizationDetails({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(async () => json({ scope: 'openid' })) })).toBeNull();
    expect(await getAuthorizationDetails({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(async () => { throw new Error('down'); }) })).toBeNull();
  });
});

describe('approveAuthorization and denyAuthorization', () => {
  it('post the decision as `action`, which is the field GoTrue validates', async () => {
    const fetchMock = vi.fn(async () => json({ redirect_url: 'https://app.example.test/auth/callback?code=x' }));
    const url = await approveAuthorization({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(fetchMock) });
    expect(url).toBe('https://app.example.test/auth/callback?code=x');
    const [endpoint, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(endpoint).toBe('https://id.example.test/auth/v1/oauth/authorizations/a1/consent');
    expect(JSON.parse(init.body as string)).toEqual({ action: 'approve' });

    await denyAuthorization({ config, accessToken: 'at', authorizationId: 'a1', fetch: asFetch(fetchMock) });
    expect(JSON.parse((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body as string)).toEqual({ action: 'deny' });
  });
});
