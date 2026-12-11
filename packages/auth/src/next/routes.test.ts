// Route and proxy behaviour with real RS256 tokens and a fake identity provider. Nothing here mocks token
// verification, so a wrong audience or client claim fails the way it would against Supabase.
import { beforeEach, describe, expect, it } from 'vitest';
import { defineProjectAuth } from '../config/index.js';
import { cookieNames, createLoginTransaction, serializeTransaction, transactionCookieName } from '../core/index.js';
import { clearJwksCache } from './jwt.js';
import { clearRefreshCache } from './refresh.js';
import { createAuthRouteHandler, createAuthRoutes, userFromClaims } from './routes.js';
import { authProxy } from './proxy.js';
import { CLIENT_ID, ISSUER, createKeyPair, jwksResponse, makeClaims, nowSeconds, sign, type KeyPair } from '../test/jwt-fixtures.js';

const APP = 'https://app.example.test';
const HUB = 'https://hub.example.test';
const names = cookieNames(true);

const config = defineProjectAuth({ projectId: 'test-project', appUrl: APP, hubUrl: HUB, issuerUrl: ISSUER, clientId: CLIENT_ID, clientSecret: 'secret', protectedPaths: ['/'] });

interface Provider {
  fetch: typeof fetch;
  calls: Array<{ method: string; url: string; auth: string | null; body: string }>;
}

/** A fake provider: JWKS, token endpoint (code and refresh) and logout, each scriptable. */
function provider(keys: KeyPair, handlers: { token?: (body: URLSearchParams) => Response | Promise<Response>; logout?: (bearer: string | null) => Response; jwks?: () => Response }): Provider {
  const calls: Provider['calls'] = [];
  const impl = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    calls.push({ method: init?.method ?? 'GET', url, auth: headers.get('authorization'), body: String(init?.body ?? '') });
    if (url.endsWith('/.well-known/jwks.json')) return handlers.jwks ? handlers.jwks() : jwksResponse([keys]);
    if (url.endsWith('/oauth/token')) return handlers.token!(new URLSearchParams(String(init?.body)));
    if (url.includes('/logout')) return handlers.logout ? handlers.logout(headers.get('authorization')) : new Response(null, { status: 204 });
    return new Response('unexpected', { status: 500 });
  };
  return { fetch: impl as unknown as typeof fetch, calls };
}

const tokenJson = (body: Record<string, unknown>) => new Response(JSON.stringify({ token_type: 'Bearer', expires_in: 600, ...body }), { status: 200 });

function cookieHeader(values: Record<string, string>): string {
  return Object.entries(values).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('; ');
}

function setCookies(response: Response): string[] {
  return response.headers.getSetCookie();
}

describe('userFromClaims', () => {
  const base = { sub: 'u1', email: 'a@b.test', exp: 0, iat: 0 } as unknown as Parameters<typeof userFromClaims>[0];

  it('carries the chosen avatar id so projects can show the same picture as the hub', () => {
    const user = userFromClaims({ ...base, user_metadata: { display_name: 'Max', avatar: 'calico' } } as typeof base);
    expect(user).toMatchObject({ id: 'u1', displayName: 'Max', avatar: 'calico' });
  });

  it('leaves the avatar out when it is missing or not a string', () => {
    expect(userFromClaims({ ...base, user_metadata: { avatar: 7 } } as typeof base).avatar).toBeUndefined();
    expect(userFromClaims(base).avatar).toBeUndefined();
  });
});

describe('project auth routes', () => {
  let keys: KeyPair;

  beforeEach(async () => {
    clearJwksCache();
    clearRefreshCache();
    keys = await createKeyPair();
  });

  describe('callback', () => {
    async function start() {
      const transaction = await createLoginTransaction({ returnTo: '/dashboard' });
      const request = (code = 'code-1', state = transaction.state) =>
        new Request(`${APP}/auth/callback?code=${code}&state=${state}`, {
          headers: { cookie: cookieHeader({ [transactionCookieName(names.transaction, transaction.state)!]: serializeTransaction(transaction) }) },
        });
      return { transaction, request };
    }

    it('keeps one transaction cookie per login attempt, so two tabs signing in together both complete', async () => {
      const routes = createAuthRoutes(config, { fetch: provider(keys, { token: async () => tokenJson({ access_token: await sign(keys, makeClaims()), refresh_token: 'rt-1' }) }).fetch });
      const first = await routes.login(new Request(`${APP}/auth/login?returnTo=/a`));
      const second = await routes.login(new Request(`${APP}/auth/login?returnTo=/b`));
      const cookieOf = (response: Response) => {
        const [pair] = setCookies(response)[0]!.split(';');
        const [name, value] = [pair!.slice(0, pair!.indexOf('=')), pair!.slice(pair!.indexOf('=') + 1)];
        return { name, value: decodeURIComponent(value) };
      };
      const a = cookieOf(first);
      const b = cookieOf(second);
      expect(a.name).not.toBe(b.name);
      // The browser now holds both cookies; the callback for the first attempt still finds its own.
      const stateA = new URL(first.headers.get('location')!).searchParams.get('state');
      const jar = cookieHeader({ [a.name]: a.value, [b.name]: b.value });
      const done = await routes.callback(new Request(`${APP}/auth/callback?code=c&state=${stateA}`, { headers: { cookie: jar } }));
      expect(done.headers.get('location')).toBe('/a');
      // It clears only its own cookie.
      expect(setCookies(done).some((value) => value.startsWith(`${b.name}=`))).toBe(false);
    });

    it('signs in with a real access token (aud authenticated, client_id) and an ID token whose aud is the client id', async () => {
      const { transaction, request } = await start();
      const accessToken = await sign(keys, makeClaims());
      const idToken = await sign(keys, makeClaims({ aud: CLIENT_ID, client_id: undefined, nonce: transaction.nonce }));
      const fake = provider(keys, { token: () => tokenJson({ access_token: accessToken, refresh_token: 'rt-1', id_token: idToken }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).callback(request());
      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/dashboard');
      const cookies = setCookies(response).join('\n');
      expect(cookies).toContain(`${names.access}=`);
      expect(cookies).toContain(`${names.refresh}=rt-1`);
    });

    it('signs in with only an access token when the provider returns no ID token', async () => {
      const { request } = await start();
      const fake = provider(keys, { token: async () => tokenJson({ access_token: await sign(keys, makeClaims()), refresh_token: 'rt-1' }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).callback(request());
      expect(response.headers.get('location')).toBe('/dashboard');
    });

    it('refuses an access token that belongs to a different client', async () => {
      const { request } = await start();
      const fake = provider(keys, { token: async () => tokenJson({ access_token: await sign(keys, makeClaims({ client_id: 'another-project' })) }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).callback(request());
      expect(response.headers.get('location')).toContain('/auth/error');
      expect(setCookies(response).join('\n')).not.toContain(`${names.access}=ey`);
    });

    it('refuses an ID token with the wrong nonce', async () => {
      const { request } = await start();
      const fake = provider(keys, {
        token: async () => tokenJson({
          access_token: await sign(keys, makeClaims()),
          id_token: await sign(keys, makeClaims({ aud: CLIENT_ID, client_id: undefined, nonce: 'someone-elses' })),
        }),
      });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).callback(request());
      expect(response.headers.get('location')).toContain('/auth/error');
    });

    it('refuses an ID token for a different user than the access token', async () => {
      const { transaction, request } = await start();
      const fake = provider(keys, {
        token: async () => tokenJson({
          access_token: await sign(keys, makeClaims({ sub: 'user-1' })),
          id_token: await sign(keys, makeClaims({ sub: 'user-2', aud: CLIENT_ID, client_id: undefined, nonce: transaction.nonce })),
        }),
      });
      expect((await createAuthRoutes(config, { fetch: fake.fetch }).callback(request())).headers.get('location')).toContain('/auth/error');
    });
  });

  describe('token refresh', () => {
    it('refreshes an expired access token and verifies the new access token, not the ID token', async () => {
      const expired = await sign(keys, makeClaims({ exp: nowSeconds() - 600 }));
      const fresh = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).token(
        new Request(`${APP}/auth/token`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: expired, [names.refresh]: 'rt-1' }) } }),
      );
      expect(response.status).toBe(200);
      expect(((await response.json()) as { accessToken: string }).accessToken).toBe(fresh);
      expect(setCookies(response).join('\n')).toContain(`${names.refresh}=rt-2`);
    });

    it('?refresh=1 swaps in a fresh token even though the current one is still valid', async () => {
      const current = await sign(keys, makeClaims());
      const fresh = await sign(keys, makeClaims({ user_metadata: { avatar: 'calico' } }));
      const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
      const request = (url: string) => new Request(url, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: current, [names.refresh]: 'rt-1' }) } });
      const routes = createAuthRoutes(config, { fetch: fake.fetch });

      const plain = await routes.token(request(`${APP}/auth/token`));
      expect(((await plain.json()) as { accessToken: string }).accessToken).toBe(current);

      const forced = await routes.token(request(`${APP}/auth/token?refresh=1`));
      const body = (await forced.json()) as { accessToken: string; user: { avatar?: string } };
      expect(body.accessToken).toBe(fresh);
      expect(body.user.avatar).toBe('calico');
      expect(setCookies(forced).join('\n')).toContain(`${names.refresh}=rt-2`);
    });

    it('?refresh=1 without a refresh token still answers with the valid access token', async () => {
      const current = await sign(keys, makeClaims());
      const response = await createAuthRoutes(config, { fetch: provider(keys, { token: () => tokenJson({}) }).fetch }).token(
        new Request(`${APP}/auth/token?refresh=1`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: current }) } }),
      );
      expect(response.status).toBe(200);
    });

    it('?refresh=1 falls back to the valid access token when the refresh cannot be done', async () => {
      const current = await sign(keys, makeClaims());
      const request = () =>
        new Request(`${APP}/auth/token?refresh=1`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: current, [names.refresh]: 'rt-1' }) } });
      const rejected = await createAuthRoutes(config, { fetch: provider(keys, { token: () => new Response('{}', { status: 400 }) }).fetch }).token(request());
      expect(rejected.status).toBe(200);
      expect(((await rejected.json()) as { accessToken: string }).accessToken).toBe(current);

      clearRefreshCache();
      const down = await createAuthRoutes(config, { fetch: provider(keys, { token: () => new Response('{}', { status: 503 }) }).fetch }).token(request());
      expect(down.status).toBe(200);
      expect(((await down.json()) as { accessToken: string }).accessToken).toBe(current);
    });

    it('answers 503 without clearing cookies when the key set is unreachable', async () => {
      const token = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({}), jwks: () => new Response('down', { status: 503 }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).token(
        new Request(`${APP}/auth/token`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: token, [names.refresh]: 'rt-1' }) } }),
      );
      expect(response.status).toBe(503);
      expect(setCookies(response)).toEqual([]);
    });

    it('enforces config.access (user-ids) on both cached and refreshed tokens, returning 403 while keeping cookies', async () => {
      const restricted = defineProjectAuth({
        projectId: 'restricted',
        appUrl: APP,
        hubUrl: HUB,
        issuerUrl: ISSUER,
        clientId: CLIENT_ID,
        clientSecret: 'secret',
        access: { kind: 'user-ids', userIds: ['owner-only'] },
      });
      const deniedToken = await sign(keys, makeClaims({ sub: 'outsider' }));
      const expiredToken = await sign(keys, makeClaims({ sub: 'outsider', exp: nowSeconds() - 600 }));
      const refreshedDenied = await sign(keys, makeClaims({ sub: 'outsider' }));
      const fake = provider(keys, { token: () => tokenJson({ access_token: refreshedDenied, refresh_token: 'rt-2' }) });
      const routes = createAuthRoutes(restricted, { fetch: fake.fetch });

      const cached = await routes.token(
        new Request(`${APP}/auth/token`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: deniedToken }) } }),
      );
      expect(cached.status).toBe(403);
      expect(await cached.json()).toEqual({ error: 'forbidden' });
      expect(setCookies(cached)).toEqual([]);

      const refreshed = await routes.token(
        new Request(`${APP}/auth/token`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: expiredToken, [names.refresh]: 'rt-1' }) } }),
      );
      expect(refreshed.status).toBe(403);
      expect(await refreshed.json()).toEqual({ error: 'forbidden' });
      expect(setCookies(refreshed).join('\n')).toContain(`${names.refresh}=rt-2`);
      expect(setCookies(refreshed).some((c) => c.includes('Max-Age=0'))).toBe(false);
    });
  });

  describe('createAuthRouteHandler catch-all', () => {
    it('dispatches login, callback, token on GET and logout on POST, and returns 405/404 otherwise', async () => {
      const token = await sign(keys, makeClaims());
      const fake = provider(keys, {});
      const handler = createAuthRouteHandler(config, { fetch: fake.fetch });

      const loginRes = await handler.GET(new Request(`${APP}/auth/login?returnTo=/x`), { params: Promise.resolve({ auth: ['login'] }) });
      expect(loginRes.status).toBe(302);
      expect(loginRes.headers.get('location')).toContain('/oauth/authorize');

      const tokenRes = await handler.GET(
        new Request(`${APP}/auth/token`, { headers: { 'x-wds-auth': '1', 'sec-fetch-site': 'same-origin', cookie: cookieHeader({ [names.access]: token }) } }),
      );
      expect(tokenRes.status).toBe(200);

      const logoutRes = await handler.POST(
        new Request(`${APP}/auth/logout`, { method: 'POST', headers: { origin: APP, cookie: cookieHeader({ [names.access]: token }) } }),
        { params: Promise.resolve({ auth: ['logout'] }) },
      );
      expect(logoutRes.status).toBe(200);

      expect((await handler.GET(new Request(`${APP}/auth/logout`), { params: Promise.resolve({ auth: ['logout'] }) })).status).toBe(405);
      expect((await handler.POST(new Request(`${APP}/auth/login`, { method: 'POST' }), { params: Promise.resolve({ auth: ['login'] }) })).status).toBe(405);
      expect((await handler.GET(new Request(`${APP}/auth/unknown`), { params: Promise.resolve({ auth: ['unknown'] }) })).status).toBe(404);
      expect((await handler.GET(new Request(`${APP}/auth/login/extra`), { params: Promise.resolve({ auth: ['login', 'extra'] }) })).status).toBe(404);
    });
  });

  describe('logout', () => {
    const post = (cookies: Record<string, string>) =>
      new Request(`${APP}/auth/logout`, { method: 'POST', headers: { origin: APP, cookie: cookieHeader(cookies) } });

    it('revokes globally with a valid access token and clears the cookies', async () => {
      const token = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({}) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(post({ [names.access]: token, [names.refresh]: 'rt-1' }));
      expect(response.status).toBe(200);
      expect(fake.calls.find((call) => call.url.includes('/logout'))?.url).toContain('scope=global');
      expect(setCookies(response).every((value) => value.includes('Max-Age=0'))).toBe(true);
    });

    it('refreshes first when the access token has expired, then revokes with the new token', async () => {
      const expired = await sign(keys, makeClaims({ exp: nowSeconds() - 600 }));
      const fresh = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(post({ [names.access]: expired, [names.refresh]: 'rt-1' }));
      expect(response.status).toBe(200);
      const revoke = fake.calls.find((call) => call.url.includes('/logout'));
      expect(revoke?.auth).toBe(`Bearer ${fresh}`);
      expect(revoke?.url).toContain('scope=global');
    });

    it('refreshes when there is only a refresh cookie', async () => {
      const fresh = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(post({ [names.refresh]: 'rt-1' }));
      expect(response.status).toBe(200);
      expect(fake.calls.some((call) => call.url.includes('/logout'))).toBe(true);
    });

    it('reports a failed revoke and keeps the cookies so the user can try again', async () => {
      const token = await sign(keys, makeClaims());
      const fake = provider(keys, { token: () => tokenJson({}), logout: () => new Response('nope', { status: 500 }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(post({ [names.access]: token }));
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({ error: 'revoke_failed' });
      expect(setCookies(response)).toEqual([]);
    });

    it('treats a refresh token the provider rejects as already signed out and clears the cookies', async () => {
      const expired = await sign(keys, makeClaims({ exp: nowSeconds() - 600 }));
      const fake = provider(keys, { token: () => new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(post({ [names.access]: expired, [names.refresh]: 'dead' }));
      expect(response.status).toBe(200);
      expect(setCookies(response).every((value) => value.includes('Max-Age=0'))).toBe(true);
    });

    it('rejects a cross-origin request', async () => {
      const fake = provider(keys, { token: () => tokenJson({}) });
      const response = await createAuthRoutes(config, { fetch: fake.fetch }).logout(new Request(`${APP}/auth/logout`, { method: 'POST', headers: { origin: 'https://evil.test' } }));
      expect(response.status).toBe(403);
    });
  });
});

describe('authProxy', () => {
  let keys: KeyPair;
  beforeEach(async () => {
    clearJwksCache();
    clearRefreshCache();
    keys = await createKeyPair();
  });
  const request = (cookies: Record<string, string>) => new Request(`${APP}/dashboard`, { headers: { cookie: cookieHeader(cookies) } });

  it('sends one refresh to the provider when several requests carry the same refresh token', async () => {
    const fresh = await sign(keys, makeClaims());
    const expired = await sign(keys, makeClaims({ exp: nowSeconds() - 600 }));
    const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
    const results = await Promise.all([1, 2, 3].map(() => authProxy(request({ [names.access]: expired, [names.refresh]: 'rt-1' }), config, { fetch: fake.fetch })));
    expect(fake.calls.filter((call) => call.url.endsWith('/oauth/token'))).toHaveLength(1);
    for (const result of results) {
      expect(result.type).toBe('next');
      expect(result.cookies.join('\n')).toContain(`${names.refresh}=rt-2`);
    }
    // A request that arrives just after, still holding the spent token, gets the same pair instead of a refusal.
    const late = await authProxy(request({ [names.access]: expired, [names.refresh]: 'rt-1' }), config, { fetch: fake.fetch });
    expect(late.type).toBe('next');
    expect(fake.calls.filter((call) => call.url.endsWith('/oauth/token'))).toHaveLength(1);
  });

  it('redirects without clearing cookies when the provider refuses the refresh token', async () => {
    const fake = provider(keys, { token: () => new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }) });
    const result = await authProxy(request({ [names.access]: await sign(keys, makeClaims({ exp: nowSeconds() - 600 })), [names.refresh]: 'spent' }), config, { fetch: fake.fetch });
    expect(result.type).toBe('redirect');
    expect(result.cookies).toEqual([]);
  });

  it('lets a valid session through', async () => {
    const token = await sign(keys, makeClaims());
    const fake = provider(keys, {});
    const result = await authProxy(request({ [names.access]: token }), config, { fetch: fake.fetch });
    expect(result.type).toBe('next');
    expect(result.user?.id).toBe('user-1');
  });

  it('refreshes silently with the refresh cookie and verifies the new access token', async () => {
    const fresh = await sign(keys, makeClaims());
    const fake = provider(keys, { token: () => tokenJson({ access_token: fresh, refresh_token: 'rt-2' }) });
    const result = await authProxy(request({ [names.access]: await sign(keys, makeClaims({ exp: nowSeconds() - 600 })), [names.refresh]: 'rt-1' }), config, { fetch: fake.fetch });
    expect(result.type).toBe('next');
    expect(result.cookies.join('\n')).toContain(`${names.refresh}=rt-2`);
  });

  it('redirects to login and clears cookies when the session is really invalid', async () => {
    const fake = provider(keys, {});
    const result = await authProxy(request({ [names.access]: await sign(keys, makeClaims({ client_id: 'other' })) }), config, { fetch: fake.fetch });
    expect(result.type).toBe('redirect');
    expect(result.cookies.some((value) => value.includes('Max-Age=0'))).toBe(true);
  });

  it('answers 503 and keeps the cookies when the key set is unreachable', async () => {
    const token = await sign(keys, makeClaims());
    const fake = provider(keys, { jwks: () => new Response('down', { status: 503 }) });
    const result = await authProxy(request({ [names.access]: token, [names.refresh]: 'rt-1' }), config, { fetch: fake.fetch });
    expect(result.type).toBe('unavailable');
    expect(result.status).toBe(503);
    expect(result.cookies).toEqual([]);
  });
});
