import { describe, expect, it, vi } from 'vitest';
import { defineHubAuth } from '../config/index.js';
import { handleAvatarRequest, type AvatarRequestDeps } from './profile.js';

const ISSUER = 'https://idp.example.test';
const config = defineHubAuth({ siteUrl: 'https://hub.example.test', issuerUrl: ISSUER, publishableKey: 'pub', serviceRoleKey: 'service-secret' });
const clients = [
  { projectId: 'riphsa', name: 'riphsa', clientId: 'client-riphsa', redirectUris: ['https://riphsa.example.test/auth/callback'], returnOrigins: ['https://riphsa.example.test'] },
  { projectId: 'vaultessed', name: 'vaultessed', clientId: 'client-vault', redirectUris: ['https://vault.example.test/auth/callback'], returnOrigins: ['https://vault.example.test'] },
];

function deps(overrides: Partial<AvatarRequestDeps> = {}): AvatarRequestDeps & { fetchMock: ReturnType<typeof vi.fn> } {
  const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
  return {
    clients,
    config,
    isAvatarId: (value) => value === 'calico' || value === 'tabby',
    verify: async (token) => (token === 'good' ? { sub: 'user-1', client_id: 'client-riphsa' } : token === 'vault' ? { sub: 'user-1', client_id: 'client-vault' } : null),
    fetch: fetchMock as unknown as typeof fetch,
    fetchMock,
    ...overrides,
  };
}

function post(body: unknown, { origin = 'https://riphsa.example.test', token = 'good' }: { origin?: string | null; token?: string | null } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (origin) headers.origin = origin;
  if (token) headers.authorization = `Bearer ${token}`;
  return new Request('https://hub.example.test/api/profile', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
}

describe('handleAvatarRequest', () => {
  it('saves the avatar for the token owner with the admin key and allows only that origin', async () => {
    const d = deps();
    const res = await handleAvatarRequest(post({ avatar: 'calico' }), d);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://riphsa.example.test');
    expect(d.fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = d.fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${ISSUER}/auth/v1/admin/users/user-1`);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body as string)).toEqual({ user_metadata: { avatar: 'calico' } });
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer service-secret');
  });

  it('null clears the avatar back to initials', async () => {
    const d = deps();
    expect((await handleAvatarRequest(post({ avatar: null }), d)).status).toBe(200);
    expect(JSON.parse((d.fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ user_metadata: { avatar: null } });
  });

  it('refuses a caller whose origin is not a registered project, without reading the token', async () => {
    for (const origin of ['https://evil.example.test', 'https://riphsa.example.test.evil.test', 'http://riphsa.example.test', null]) {
      const d = deps({ verify: vi.fn() });
      const res = await handleAvatarRequest(post({ avatar: 'calico' }, { origin }), d);
      expect(res.status).toBe(403);
      expect(d.verify).not.toHaveBeenCalled();
      expect(d.fetchMock).not.toHaveBeenCalled();
    }
  });

  it('refuses a missing or invalid token', async () => {
    expect((await handleAvatarRequest(post({ avatar: 'calico' }, { token: null }), deps())).status).toBe(401);
    expect((await handleAvatarRequest(post({ avatar: 'calico' }, { token: 'bad' }), deps())).status).toBe(401);
  });

  it('refuses a token issued to a different project than the page calling', async () => {
    const d = deps();
    const res = await handleAvatarRequest(post({ avatar: 'calico' }, { token: 'vault' }), d); // vaultessed token from riphsa's origin
    expect(res.status).toBe(403);
    expect(d.fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a token that carries no registered client id (a hub session token)', async () => {
    const d = deps({ verify: async () => ({ sub: 'user-1' }) });
    expect((await handleAvatarRequest(post({ avatar: 'calico' }), d)).status).toBe(403);
  });

  it('accepts only catalogue avatar ids and nothing else in the body', async () => {
    for (const body of [{ avatar: 'not-a-cat' }, { avatar: 7 }, { avatar: { id: 'calico' } }, {}, '{not json', '[]']) {
      const d = deps();
      expect((await handleAvatarRequest(post(body), d)).status).toBe(400);
      expect(d.fetchMock).not.toHaveBeenCalled();
    }
  });

  it('only ever writes the avatar key, even if the body carries more', async () => {
    const d = deps();
    await handleAvatarRequest(post({ avatar: 'tabby', display_name: 'x', email: 'a@b.test', password: 'p' }), d);
    expect(JSON.parse((d.fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ user_metadata: { avatar: 'tabby' } });
  });

  it('rejects an oversized body', async () => {
    expect((await handleAvatarRequest(post({ avatar: 'calico', pad: 'x'.repeat(2000) }), deps())).status).toBe(413);
  });

  it('answers 502 when the identity provider refuses, and 503 without the admin key', async () => {
    expect((await handleAvatarRequest(post({ avatar: 'calico' }), deps({ fetch: (async () => new Response('no', { status: 500 })) as unknown as typeof fetch }))).status).toBe(502);
    const noKey = defineHubAuth({ siteUrl: 'https://hub.example.test', issuerUrl: ISSUER, publishableKey: 'pub' });
    expect((await handleAvatarRequest(post({ avatar: 'calico' }), deps({ config: noKey }))).status).toBe(503);
  });

  describe('preflight', () => {
    const preflight = (origin: string | null) => new Request('https://hub.example.test/api/profile', { method: 'OPTIONS', headers: origin ? { origin } : {} });

    it('answers a registered origin with exactly POST and the two headers', async () => {
      const res = await handleAvatarRequest(preflight('https://vault.example.test'), deps());
      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('https://vault.example.test');
      expect(res.headers.get('access-control-allow-methods')).toBe('POST');
      expect(res.headers.get('access-control-allow-headers')).toBe('authorization, content-type');
    });

    it('gives no CORS permission to any other origin', async () => {
      const res = await handleAvatarRequest(preflight('https://evil.example.test'), deps());
      expect(res.status).toBe(403);
      expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });
  });

  it('refuses other methods', async () => {
    expect((await handleAvatarRequest(new Request('https://hub.example.test/api/profile'), deps())).status).toBe(405);
  });
});

describe('handleAvatarRequest display name', () => {
  it('saves a trimmed display name as display_name and only the keys that were sent', async () => {
    const d = deps();
    const res = await handleAvatarRequest(post({ displayName: '  Max  ' }), d);
    expect(res.status).toBe(200);
    expect(JSON.parse((d.fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ user_metadata: { display_name: 'Max' } });
  });

  it('saves the name and avatar together', async () => {
    const d = deps();
    expect((await handleAvatarRequest(post({ displayName: 'Max', avatar: 'tabby' }), d)).status).toBe(200);
    expect(JSON.parse((d.fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ user_metadata: { display_name: 'Max', avatar: 'tabby' } });
  });

  it('refuses an empty or non-string display name without calling the admin API', async () => {
    for (const body of [{ displayName: '   ' }, { displayName: 5 }, { displayName: 'x'.repeat(500) }]) {
      const d = deps();
      expect((await handleAvatarRequest(post(body), d)).status).toBe(400);
      expect(d.fetchMock).not.toHaveBeenCalled();
    }
  });

  it('allows http localhost origins only when config.allowLocalhost is true', async () => {
    const localClient = {
      projectId: 'local',
      name: 'Local',
      clientId: 'client-local',
      redirectUris: ['http://localhost:4000/auth/callback'],
      returnOrigins: ['http://localhost:4000'],
    };
    const devConfig = defineHubAuth({ siteUrl: 'http://localhost:4320', issuerUrl: ISSUER, publishableKey: 'pub', serviceRoleKey: 'service-secret', allowLocalhost: true });
    const allowed = await handleAvatarRequest(
      post({ displayName: 'Max' }, { origin: 'http://localhost:4000', token: 'local' }),
      deps({ config: devConfig, clients: [localClient], verify: async () => ({ sub: 'user-1', client_id: 'client-local' }) }),
    );
    expect(allowed.status).toBe(200);

    const denied = await handleAvatarRequest(
      post({ displayName: 'Max' }, { origin: 'http://localhost:4000', token: 'local' }),
      deps({ clients: [localClient], verify: async () => ({ sub: 'user-1', client_id: 'client-local' }) }),
    );
    expect(denied.status).toBe(403);
  });
});
