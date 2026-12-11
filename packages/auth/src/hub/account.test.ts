import { beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('updateDisplayName with an avatar', () => {
  it('sends the avatar id next to the display name, and null clears it', async () => {
    const fetchMock = vi.fn(async () => json({ id: 'u1' }));
    await updateDisplayName({ accessToken: 'at', displayName: 'Max', avatar: 'calico', config, fetch: fetchMock as unknown as typeof fetch });
    expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ data: { display_name: 'Max', avatar: 'calico' } });
    await updateDisplayName({ accessToken: 'at', displayName: 'Max', avatar: null, config, fetch: fetchMock as unknown as typeof fetch });
    expect(JSON.parse((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body as string)).toEqual({ data: { display_name: 'Max', avatar: null } });
  });
});

describe('deleteAccount', () => {
  it('verifies the password, then deletes the user with the service key', async () => {
    const { deleteAccount } = await import('./client.js');
    const calls: Array<[string, string, Headers]> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push([init?.method ?? 'GET', url, new Headers(init?.headers)]);
      if (url.includes('grant_type=password')) return json({ access_token: 'v', expires_in: 600, user: { id: 'u1', email: 'max@example.test' } });
      return json({});
    });
    const result = await deleteAccount({ userId: 'u1', email: 'max@example.test', password: 'pw-long-enough', config, fetch: fetchMock as unknown as typeof fetch });
    expect(result).toBe('ok');
    const del = calls.find(([method]) => method === 'DELETE')!;
    expect(new URL(del[1]).pathname).toBe('/auth/v1/admin/users/u1');
    expect(del[2].get('apikey')).toBe('srv');
    expect(del[2].get('authorization')).toBe('Bearer srv');
  });

  it('does not delete when the password is wrong or no service key is configured', async () => {
    const { deleteAccount } = await import('./client.js');
    const wrong = vi.fn(async () => json({ error_description: 'Invalid login credentials' }, 400));
    expect(await deleteAccount({ userId: 'u1', email: 'a@b.test', password: 'bad', config, fetch: wrong as unknown as typeof fetch })).toBe('wrong_password');
    expect((wrong.mock.calls as unknown as Array<[string, RequestInit | undefined]>).every(([, init]) => init?.method !== 'DELETE')).toBe(true);
    const none = { ...config, serviceRoleKey: '' } as HubAuthConfig;
    const calls = vi.fn(async () => json({}));
    expect(await deleteAccount({ userId: 'u1', email: 'a@b.test', password: 'pw-long-enough', config: none, fetch: calls as unknown as typeof fetch })).toBe('failed');
    expect(calls).not.toHaveBeenCalled();
  });
});

describe('refreshHubSession', () => {
  beforeEach(async () => {
    (await import('./client.js')).clearHubRefreshCache();
  });

  it('exchanges a hub refresh token for fresh tokens and user claims', async () => {
    const { refreshHubSession } = await import('./client.js');
    const fetchMock = vi.fn(async () => json({
      access_token: 'new-at',
      refresh_token: 'new-rt',
      expires_in: 600,
      user: { id: 'u1', email: 'max@example.test', user_metadata: { display_name: 'Maxine', avatar: 'calico' } },
    }));
    const tokens = await refreshHubSession({ refreshToken: 'old-rt', config, fetch: fetchMock as unknown as typeof fetch });
    expect(tokens).toEqual({
      accessToken: 'new-at',
      refreshToken: 'new-rt',
      expiresIn: 600,
      user: { id: 'u1', email: 'max@example.test', username: undefined, displayName: 'Maxine', avatar: 'calico' },
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://id.example.test/auth/v1/token?grant_type=refresh_token');
    expect(JSON.parse(init.body as string)).toEqual({ refresh_token: 'old-rt' });
  });

  it('returns null when refresh fails or token is empty', async () => {
    const { refreshHubSession } = await import('./client.js');
    expect(await refreshHubSession({ refreshToken: '', config, fetch: vi.fn() as unknown as typeof fetch })).toBeNull();
    expect(await refreshHubSession({ refreshToken: 'bad', config, fetch: (async () => json({}, 400)) as unknown as typeof fetch })).toBeNull();
  });
});

describe('refreshHubSession with concurrent callers', () => {
  const tokenBody = { access_token: 'new-at', refresh_token: 'new-rt', expires_in: 600, user: { id: 'u1', email: 'max@example.test' } };

  beforeEach(async () => {
    (await import('./client.js')).clearHubRefreshCache();
  });

  it('sends one exchange to the provider for requests that carry the same refresh token at once', async () => {
    const { refreshHubSession } = await import('./client.js');
    const fetchMock = vi.fn(async () => json(tokenBody));
    const results = await Promise.all([1, 2, 3].map(() => refreshHubSession({ refreshToken: 'rt-1', config, fetch: fetchMock as unknown as typeof fetch })));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results.map((tokens) => tokens?.refreshToken)).toEqual(['new-rt', 'new-rt', 'new-rt']);
  });

  it('replays the finished exchange to a late request that still holds the spent token', async () => {
    const { refreshHubSession } = await import('./client.js');
    const fetchMock = vi.fn(async () => json(tokenBody));
    await refreshHubSession({ refreshToken: 'rt-1', config, fetch: fetchMock as unknown as typeof fetch });
    const late = await refreshHubSession({ refreshToken: 'rt-1', config, fetch: fetchMock as unknown as typeof fetch });
    expect(late?.accessToken).toBe('new-at');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not replay a failure, and keeps different refresh tokens apart', async () => {
    const { refreshHubSession } = await import('./client.js');
    const failing = vi.fn(async () => json({}, 503));
    expect(await refreshHubSession({ refreshToken: 'rt-1', config, fetch: failing as unknown as typeof fetch })).toBeNull();
    const working = vi.fn(async () => json(tokenBody));
    expect((await refreshHubSession({ refreshToken: 'rt-1', config, fetch: working as unknown as typeof fetch }))?.accessToken).toBe('new-at');
    expect(working).toHaveBeenCalledTimes(1);
    await refreshHubSession({ refreshToken: 'rt-other', config, fetch: working as unknown as typeof fetch });
    expect(working).toHaveBeenCalledTimes(2);
  });
});

describe('registerAccount', () => {
  it('returns neutral needsConfirmation when the email is already registered', async () => {
    const { registerAccount } = await import('./client.js');
    const fetchMock = vi.fn(async () => json({ msg: 'User already registered' }, 422));
    const result = await registerAccount({ username: 'max.b', displayName: 'Max', email: 'max@example.test', password: 'a-long-password', config, fetch: fetchMock as unknown as typeof fetch });
    expect(result).toEqual({ needsConfirmation: true });
  });
});
