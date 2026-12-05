import { describe, expect, it, vi } from 'vitest';
import { saveAvatar } from './profile.js';
import type { TokenCache } from './token.js';

const cacheWith = (token: string | null) => {
  const clear = vi.fn();
  const cache: TokenCache = { getAccessToken: async () => token, getUser: async () => null, clear };
  return { cache, clear };
};

describe('saveAvatar', () => {
  it('posts the avatar to the hub with the project token, then refreshes the project token', async () => {
    const { cache, clear } = cacheWith('at');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(await saveAvatar('calico', { cache, hubUrl: 'https://hub.example.test/', fetch: fetchMock as unknown as typeof fetch })).toBe(true);

    const [hubUrl, hubInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(hubUrl).toBe('https://hub.example.test/api/profile/');
    expect(hubInit.method).toBe('POST');
    expect((hubInit.headers as Record<string, string>).authorization).toBe('Bearer at');
    expect(hubInit.credentials).toBe('omit');
    expect(JSON.parse(hubInit.body as string)).toEqual({ avatar: 'calico' });

    expect(clear).toHaveBeenCalled();
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(tokenUrl).toBe('/auth/token?refresh=1');
    expect((tokenInit.headers as Record<string, string>)['x-wds-auth']).toBe('1');
  });

  it('is false without a token, and false (no refresh) when the hub refuses or is unreachable', async () => {
    expect(await saveAvatar('calico', { cache: cacheWith(null).cache, hubUrl: 'https://hub.example.test', fetch: vi.fn() as unknown as typeof fetch })).toBe(false);

    const refused = vi.fn(async () => new Response('no', { status: 403 }));
    expect(await saveAvatar('calico', { cache: cacheWith('at').cache, hubUrl: 'https://hub.example.test', fetch: refused as unknown as typeof fetch })).toBe(false);
    expect(refused).toHaveBeenCalledTimes(1);

    const down = vi.fn(async () => { throw new Error('offline'); });
    expect(await saveAvatar(null, { cache: cacheWith('at').cache, hubUrl: 'https://hub.example.test', fetch: down as unknown as typeof fetch })).toBe(false);
  });

  it('still reports success when only the follow-up token refresh fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      .mockRejectedValueOnce(new Error('offline'));
    expect(await saveAvatar('tabby', { cache: cacheWith('at').cache, hubUrl: 'https://hub.example.test', fetch: fetchMock as unknown as typeof fetch })).toBe(true);
  });
});

describe('saveProfile', () => {
  it('sends the display name and avatar together and leaves out what was not given', async () => {
    const { saveProfile } = await import('./profile.js');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(await saveProfile({ displayName: 'Mia' }, { cache: cacheWith('at').cache, hubUrl: 'https://hub.example.test', fetch: fetchMock as unknown as typeof fetch })).toBe(true);
    expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ displayName: 'Mia' });
  });
});
