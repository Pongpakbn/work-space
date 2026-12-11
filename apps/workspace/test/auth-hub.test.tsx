import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { serializeCookie } from '@pongpakbn/auth/core';

const {
  mockHubAuth,
  mockVerifyEmailToken,
  mockSignOutEverywhere,
  mockCurrentHubSessionWithRefresh,
  mockRefreshCurrentHubSession,
  mockRegisterAccount,
  mockUpdateDisplayName,
} = vi.hoisted(() => ({
  mockHubAuth: Object.freeze({
    siteUrl: 'https://hub.example.test',
    issuerUrl: 'https://id.example.test',
    publishableKey: 'pub',
    serviceRoleKey: 'srv',
    projects: Object.freeze([]),
    accessTokenMinutes: 10,
    allowLocalhost: false,
    configured: true,
  }),
  mockVerifyEmailToken: vi.fn(),
  mockSignOutEverywhere: vi.fn(),
  mockCurrentHubSessionWithRefresh: vi.fn(),
  mockRefreshCurrentHubSession: vi.fn(),
  mockRegisterAccount: vi.fn(),
  mockUpdateDisplayName: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    const err = new Error(`NEXT_REDIRECT:${url}`) as Error & { digest?: string };
    err.digest = `NEXT_REDIRECT;replace;${url};307;`;
    throw err;
  }),
}));

vi.mock('@/lib/auth', () => ({
  hubAuth: mockHubAuth,
  authClients: [],
  authConfigured: true,
}));

vi.mock('@pongpakbn/auth/hub', async () => {
  const actual = await vi.importActual<typeof import('@pongpakbn/auth/hub')>('@pongpakbn/auth/hub');
  return {
    ...actual,
    verifyEmailToken: mockVerifyEmailToken,
    signOutEverywhere: mockSignOutEverywhere,
    registerAccount: mockRegisterAccount,
    updateDisplayName: mockUpdateDisplayName,
  };
});

vi.mock('@/lib/hub', async () => {
  const actual = await vi.importActual<typeof import('@/lib/hub')>('@/lib/hub');
  return {
    ...actual,
    currentHubSessionWithRefresh: mockCurrentHubSessionWithRefresh,
    refreshCurrentHubSession: mockRefreshCurrentHubSession,
  };
});

import { parseSetCookie } from '@/lib/hub';
import { GET as callbackGet } from '@/app/(auth)/auth/callback/route';
import { POST as logoutPost } from '@/app/(auth)/auth/logout/route';
import { GET as sessionGet } from '@/app/(auth)/auth/session/route';
import { changePasswordAction, registerAction, resetAction, saveProfileAction } from '@/app/(auth)/actions';
import { HeaderAuth } from '@/components/header-auth';

describe('parseSetCookie', () => {
  it('decodes percent-encoded cookie values so Next does not double-encode them', () => {
    const header = serializeCookie('__Host-wds-hub-rt', 'abc+def/ghi=123', { secure: true, maxAge: 600, sameSite: 'Lax' });
    const parsed = parseSetCookie(header);
    expect(parsed).toEqual({
      name: '__Host-wds-hub-rt',
      value: 'abc+def/ghi=123',
      options: { path: '/', maxAge: 600, sameSite: 'lax', secure: true, httpOnly: true },
    });
  });
});

describe('hub /auth/callback Route Handler', () => {
  beforeEach(() => {
    mockVerifyEmailToken.mockReset();
  });

  it('sets hub session cookies on a 302 redirect for confirmed email links and recovery links', async () => {
    mockVerifyEmailToken.mockResolvedValueOnce({
      accessToken: 'hub-at',
      refreshToken: 'hub-rt',
      expiresIn: 600,
      user: { id: 'u1', email: 'max@example.test' },
    });
    const res = await callbackGet(new Request('https://hub.example.test/auth/callback/?token_hash=th-1&type=recovery'));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/reset-password/');
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toContain('__Host-wds-hub-at=hub-at');
    expect(cookies).toContain('__Host-wds-hub-rt=hub-rt');
  });

  it('redirects failed recovery links to reason=reset and failed signup links to reason=confirm', async () => {
    mockVerifyEmailToken.mockResolvedValue(null);
    const recovery = await callbackGet(new Request('https://hub.example.test/auth/callback/?token_hash=bad&type=recovery'));
    expect(recovery.status).toBe(302);
    expect(recovery.headers.get('location')).toBe('/auth/error/?reason=reset');

    const signup = await callbackGet(new Request('https://hub.example.test/auth/callback/?token_hash=bad&type=signup'));
    expect(signup.status).toBe(302);
    expect(signup.headers.get('location')).toBe('/auth/error/?reason=confirm');
  });
});

describe('hub /auth/callback email link types', () => {
  const tokens = { accessToken: 'hub-at', refreshToken: 'hub-rt', expiresIn: 600, user: { id: 'u1', email: 'max@example.test' } };

  beforeEach(() => {
    mockVerifyEmailToken.mockReset();
  });

  it.each(['signup', 'invite', 'magiclink', 'email_change', 'email'])('verifies a %s link as that type and signs the person in', async (type) => {
    mockVerifyEmailToken.mockResolvedValueOnce(tokens);
    const res = await callbackGet(new Request(`https://hub.example.test/auth/callback/?token_hash=th-1&type=${type}`));
    expect(mockVerifyEmailToken).toHaveBeenCalledWith(expect.objectContaining({ tokenHash: 'th-1', type }));
    expect(res.headers.get('location')).toBe('/');
    expect(res.headers.getSetCookie().join('\n')).toContain('__Host-wds-hub-at=hub-at');
  });

  it('treats a missing type as a signup confirmation', async () => {
    mockVerifyEmailToken.mockResolvedValueOnce(tokens);
    await callbackGet(new Request('https://hub.example.test/auth/callback/?token_hash=th-1'));
    expect(mockVerifyEmailToken).toHaveBeenCalledWith(expect.objectContaining({ type: 'signup' }));
  });

  it('refuses a type it does not know without calling the provider', async () => {
    const res = await callbackGet(new Request('https://hub.example.test/auth/callback/?token_hash=th-1&type=reauthentication'));
    expect(res.headers.get('location')).toBe('/auth/error/?reason=confirm');
    expect(mockVerifyEmailToken).not.toHaveBeenCalled();
  });
});

describe('hub /auth/logout Route Handler', () => {
  beforeEach(() => {
    mockSignOutEverywhere.mockReset();
    mockCurrentHubSessionWithRefresh.mockReset();
  });

  it('rejects requests without a matching same-origin Origin header', async () => {
    const noOrigin = await logoutPost(new Request('https://hub.example.test/auth/logout/', { method: 'POST' }));
    expect(noOrigin.status).toBe(403);
    const evil = await logoutPost(new Request('https://hub.example.test/auth/logout/', { method: 'POST', headers: { origin: 'https://evil.test' } }));
    expect(evil.status).toBe(403);
  });

  it('returns 502 and keeps rotated cookies without clearing when global revocation fails', async () => {
    mockCurrentHubSessionWithRefresh.mockResolvedValueOnce({
      session: { accessToken: 'fresh-at', refreshToken: 'fresh-rt', expiresAt: Date.now() + 600_000, user: { id: 'u1' } },
      cookies: ['__Host-wds-hub-at=fresh-at; Path=/; Max-Age=600; SameSite=Lax; Secure; HttpOnly'],
    });
    mockSignOutEverywhere.mockResolvedValueOnce(false);
    const res = await logoutPost(new Request('https://hub.example.test/auth/logout/', { method: 'POST', headers: { origin: 'https://hub.example.test' } }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'revoke_failed' });
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toContain('__Host-wds-hub-at=fresh-at');
    expect(cookies).not.toContain('Max-Age=0');
  });

  it('clears hub cookies and returns /logged-out/ when global revocation succeeds', async () => {
    mockCurrentHubSessionWithRefresh.mockResolvedValueOnce({
      session: { accessToken: 'at', expiresAt: Date.now() + 600_000, user: { id: 'u1' } },
      cookies: [],
    });
    mockSignOutEverywhere.mockResolvedValueOnce(true);
    const res = await logoutPost(new Request('https://hub.example.test/auth/logout/', { method: 'POST', headers: { origin: 'https://hub.example.test' } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ next: '/logged-out/' });
    expect(res.headers.getSetCookie().every((c) => c.includes('Max-Age=0'))).toBe(true);
  });
});

describe('hub /auth/session Route Handler', () => {
  beforeEach(() => {
    mockCurrentHubSessionWithRefresh.mockReset();
  });

  it('returns the refreshed session and attaches rotated Set-Cookie headers', async () => {
    mockCurrentHubSessionWithRefresh.mockResolvedValueOnce({
      session: { accessToken: 'new-at', expiresAt: 123456, user: { id: 'u1', displayName: 'Maxine' } },
      cookies: ['__Host-wds-hub-at=new-at; Path=/; Max-Age=600; SameSite=Lax; Secure; HttpOnly'],
    });
    const res = await sessionGet();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: { id: 'u1', displayName: 'Maxine' }, expiresAt: 123456 });
    expect(res.headers.getSetCookie().join('\n')).toContain('__Host-wds-hub-at=new-at');
  });
});

describe('HeaderAuth', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('fetches /auth/session/ with trailing slash and links to /login/ when signed out', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: 'unauthenticated' }), { status: 401 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    render(<HeaderAuth />);
    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link).toHaveAttribute('href', '/login/');
    expect(fetchMock).toHaveBeenCalledWith('/auth/session/', expect.objectContaining({ credentials: 'same-origin' }));

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ user: { id: 'u1', displayName: 'Max' } }), { status: 200 }));
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Account, Max' })).toBeInTheDocument());
  });
});

describe('hub server actions validation & refresh', () => {
  beforeEach(() => {
    mockCurrentHubSessionWithRefresh.mockReset();
    mockRefreshCurrentHubSession.mockReset();
    mockRegisterAccount.mockReset();
    mockUpdateDisplayName.mockReset();
  });

  it('validates registerAction and resetAction inputs on the server', async () => {
    const regBad = await registerAction({}, { username: 'a', displayName: '', email: 'bad', password: '123', confirmPassword: '456' });
    expect(regBad.ok).toBe(false);
    expect(mockRegisterAccount).not.toHaveBeenCalled();

    const resetBad = await resetAction({}, { password: 'short', confirmPassword: 'other' });
    expect(resetBad.ok).toBe(false);
    if (!resetBad.ok) {
      expect(resetBad.fieldErrors?.password).toBe('auth.error.password.tooShort');
      expect(resetBad.fieldErrors?.confirmPassword).toBe('auth.error.confirm.mismatch');
    }
  });

  it('returns neutral check-email when registerAccount reports needsConfirmation', async () => {
    mockRegisterAccount.mockResolvedValueOnce({ needsConfirmation: true });
    const res = await registerAction({}, {
      username: 'max.b',
      displayName: 'Max',
      email: 'max@example.test',
      password: 'a-long-password',
      confirmPassword: 'a-long-password',
    });
    expect(res).toEqual({ ok: true, status: 'check-email' });
  });

  it('rejects reusing the current password in changePasswordAction', async () => {
    mockCurrentHubSessionWithRefresh.mockResolvedValueOnce({
      session: { accessToken: 'at', expiresAt: Date.now() + 600_000, user: { id: 'u1', email: 'max@example.test' } },
      cookies: [],
    });
    const res = await changePasswordAction({
      currentPassword: 'same-password-1',
      password: 'same-password-1',
      confirmPassword: 'same-password-1',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.password).toBe('auth.error.password.same');
  });

  it('refreshes the hub session cookie after saveProfileAction succeeds', async () => {
    mockCurrentHubSessionWithRefresh.mockResolvedValueOnce({
      session: { accessToken: 'at', refreshToken: 'rt-1', expiresAt: Date.now() + 600_000, user: { id: 'u1' } },
      cookies: [],
    });
    mockUpdateDisplayName.mockResolvedValueOnce(true);
    mockRefreshCurrentHubSession.mockResolvedValueOnce(true);

    const res = await saveProfileAction({ displayName: 'Maxine' });
    expect(res).toEqual({ ok: true });
    expect(mockRefreshCurrentHubSession).toHaveBeenCalledWith('rt-1');
  });
});
