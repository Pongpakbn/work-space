import { isSameOrigin } from '@pongpakbn/auth/core';
import { clearHubSessionCookies, signOutEverywhere } from '@pongpakbn/auth/hub';
import { hubAuth } from '@/lib/auth';
import { currentHubSessionWithRefresh } from '@/lib/hub';

export const dynamic = 'force-dynamic';

function jsonResponse(body: unknown, status = 200, cookies: readonly string[] = []): Response {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

// POST only: a GET must never change server state. The hub and every project session are revoked globally.
export async function POST(request: Request): Promise<Response> {
  if (!hubAuth) return jsonResponse({ error: 'unavailable' }, 503);
  const origin = request.headers.get('origin');
  if (!isSameOrigin(request.url, origin, hubAuth.siteUrl)) return jsonResponse({ error: 'forbidden' }, 403);

  const { session, cookies: rotated } = await currentHubSessionWithRefresh({ persist: false });
  if (session) {
    const revoked = await signOutEverywhere({ accessToken: session.accessToken, config: hubAuth });
    // Keep the cookies (including any rotated pair) so "Sign out" can be retried; clearing here would hide live sessions.
    if (!revoked) return jsonResponse({ error: 'revoke_failed' }, 502, rotated);
  }
  return jsonResponse({ next: '/logged-out/' }, 200, clearHubSessionCookies(hubAuth));
}
