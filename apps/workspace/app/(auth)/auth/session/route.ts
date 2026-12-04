import { NextResponse } from 'next/server';
import { currentHubSession } from '@/lib/hub';

export const dynamic = 'force-dynamic';

// Same-origin JSON used by the catalogue header, so the catalogue pages themselves stay static.
export async function GET() {
  const session = await currentHubSession();
  if (!session) return NextResponse.json({ error: 'unauthenticated' }, { status: 401, headers: { 'cache-control': 'no-store' } });
  return NextResponse.json({ user: session.user, expiresAt: session.expiresAt }, { headers: { 'cache-control': 'no-store' } });
}
