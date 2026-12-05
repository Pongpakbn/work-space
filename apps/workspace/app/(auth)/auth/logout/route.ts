import { NextResponse } from 'next/server';
import { clearHubSessionCookies, signOutEverywhere } from '@pongpakbn/auth/hub';
import { hubAuth } from '@/lib/auth';
import { applySetCookies, currentHubSession } from '@/lib/hub';

export const dynamic = 'force-dynamic';

// POST only: a GET must never change server state. The hub and every project session are revoked globally.
export async function POST(request: Request) {
  if (!hubAuth) return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  const origin = request.headers.get('origin');
  if (origin && origin !== hubAuth.siteUrl) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const session = await currentHubSession();
  if (session) await signOutEverywhere({ accessToken: session.accessToken, config: hubAuth });
  await applySetCookies(clearHubSessionCookies(hubAuth));
  return NextResponse.json({ next: '/logged-out' }, { headers: { 'cache-control': 'no-store' } });
}
