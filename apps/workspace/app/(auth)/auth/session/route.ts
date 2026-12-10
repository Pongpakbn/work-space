import { currentHubSessionWithRefresh } from '@/lib/hub';

export const dynamic = 'force-dynamic';

// Same-origin JSON used by the catalogue header, so the catalogue pages themselves stay static.
// Refreshes an expired hub access cookie via `__Host-wds-hub-rt` and attaches any rotated cookies.
export async function GET(): Promise<Response> {
  const { session, cookies } = await currentHubSessionWithRefresh({ persist: false });
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  if (!session) return new Response(JSON.stringify({ error: 'unauthenticated' }), { status: 401, headers });
  return new Response(JSON.stringify({ user: session.user, expiresAt: session.expiresAt }), { status: 200, headers });
}
