import { verifyEmailToken, createHubSessionCookies } from '@pongpakbn/auth/hub';
import { hubAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

type EmailType = 'signup' | 'recovery' | 'email';

function redirectResponse(location: string, cookies: readonly string[] = []): Response {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

// Supabase email links land here once the Site URL is the hub: confirmation, recovery, and magic links.
// Implemented as a Route Handler (not a Server Component page) so Set-Cookie headers can be written legally.
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get('token_hash') ?? '';
  const rawType = url.searchParams.get('type') ?? 'signup';
  const type: EmailType = rawType === 'recovery' || rawType === 'email' ? rawType : 'signup';
  const errorReason = type === 'recovery' ? 'reset' : 'confirm';

  if (!hubAuth || !tokenHash) return redirectResponse(`/auth/error/?reason=${errorReason}`);

  const tokens = await verifyEmailToken({ tokenHash, type, config: hubAuth });
  if (!tokens) return redirectResponse(`/auth/error/?reason=${errorReason}`);

  const cookies = createHubSessionCookies(hubAuth, tokens);
  return redirectResponse(type === 'recovery' ? '/reset-password/' : '/', cookies);
}
