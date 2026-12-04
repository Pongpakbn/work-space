import { describe, expect, it, vi } from 'vitest';
import { changePassword, updateDisplayName } from './client.js';
import type { HubAuthConfig } from '../config/index.js';

const config = {
  issuerUrl: 'https://id.example.test',
  siteUrl: 'https://hub.example.test',
  publishableKey: 'pub',
  serviceRoleKey: 'srv',
  configured: true,
} as unknown as HubAuthConfig;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('updateDisplayName', () => {
  it('puts display_name into user metadata with the user token', async () => {
    const fetchMock = vi.fn(async () => json({ id: 'u1' }));
    const ok = await updateDisplayName({ accessToken: 'at', displayName: ' Max ', config, fetch: fetchMock as unknown as typeof fetch });
    expect(ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://id.example.test/auth/v1/user');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body as string)).toEqual({ data: { display_name: 'Max' } });
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer at');
  });

  it('returns false on failure and on network error', async () => {
    expect(await updateDisplayName({ accessToken: 'at', displayName: 'x', config, fetch: (async () => json({}, 401)) as unknown as typeof fetch })).toBe(false);
    expect(await updateDisplayName({ accessToken: 'at', displayName: 'x', config, fetch: (async () => { throw new Error('down'); }) as unknown as typeof fetch })).toBe(false);
  });
});

describe('changePassword', () => {
  const user = { id: 'u1', email: 'max@example.test' };

  it('rejects a wrong current password without changing anything', async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      calls.push(url);
      return json({ error_description: 'Invalid login credentials' }, 400);
    });
    const result = await changePassword({ accessToken: 'at', email: user.email, currentPassword: 'bad', newPassword: 'a-long-new-password', config, fetch: fetchMock as unknown as typeof fetch });
    expect(result).toBe('wrong_current');
    expect(calls.some((url) => url.endsWith('/auth/v1/user'))).toBe(false);
  });

  it('verifies the current password, drops the verification session, then sets the new one', async () => {
    const calls: Array<[string, string]> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push([init?.method ?? 'GET', url]);
      if (url.includes('grant_type=password')) return json({ access_token: 'verify-at', expires_in: 600, user });
      return json({ id: 'u1' });
    });
    const result = await changePassword({ accessToken: 'at', email: user.email, currentPassword: 'old-password-1', newPassword: 'a-long-new-password', config, fetch: fetchMock as unknown as typeof fetch });
    expect(result).toBe('ok');
    expect(calls.map(([m, u]) => `${m} ${new URL(u).pathname}${new URL(u).search}`)).toEqual([
      'POST /auth/v1/token?grant_type=password',
      'POST /auth/v1/logout?scope=local',
      'PUT /auth/v1/user',
    ]);
  });

  it('reports failed when the update itself is refused', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('grant_type=password')) return json({ access_token: 'v', expires_in: 600, user });
      if (url.includes('/logout')) return json({});
      return json({}, 422);
    });
    expect(await changePassword({ accessToken: 'at', email: user.email, currentPassword: 'old-password-1', newPassword: 'a-long-new-password', config, fetch: fetchMock as unknown as typeof fetch })).toBe('failed');
  });
});

describe('signInWithUsername username lookup', () => {
  it('calls the lookup RPC with the service key as both apikey and bearer, so sb_secret_ keys work', async () => {
    const { signInWithUsername } = await import('./client.js');
    const seen: Array<{ url: string; headers: Headers }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      seen.push({ url, headers: new Headers(init?.headers) });
      if (url.includes('login_email_for_username')) return json('max@example.test');
      return json({ access_token: 'at', expires_in: 600, user: { id: 'u1', email: 'max@example.test' } });
    });
    await signInWithUsername({ identifier: 'Max.B', password: 'pw-long-enough', config, fetch: fetchMock as unknown as typeof fetch });
    const lookup = seen.find((call) => call.url.includes('login_email_for_username'))!;
    expect(lookup.headers.get('apikey')).toBe('srv');
    expect(lookup.headers.get('authorization')).toBe('Bearer srv');
    const login = seen.find((call) => call.url.includes('grant_type=password'))!;
    expect(login.headers.get('apikey')).toBe('pub');
  });
});
