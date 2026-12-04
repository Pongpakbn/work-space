import { redirect } from 'next/navigation';
import { verifyEmailToken, createHubSessionCookies } from '@pongpakbn/auth/hub';
import { hubAuth } from '@/lib/auth';
import { applySetCookies } from '@/lib/hub';

type EmailType = 'signup' | 'recovery' | 'email';

// Supabase email links land here once the Site URL is the hub: confirmation, recovery, and magic links.
export default async function AuthCallbackPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const tokenHash = typeof params.token_hash === 'string' ? params.token_hash : '';
  const rawType = typeof params.type === 'string' ? params.type : 'signup';
  const type: EmailType = rawType === 'recovery' || rawType === 'email' ? rawType : 'signup';

  if (!hubAuth || !tokenHash) redirect('/auth/error?reason=confirm');

  const tokens = await verifyEmailToken({ tokenHash, type, config: hubAuth });
  if (!tokens) redirect('/auth/error?reason=confirm');

  await applySetCookies(createHubSessionCookies(hubAuth, tokens));
  redirect(type === 'recovery' ? '/reset-password' : '/');
}
