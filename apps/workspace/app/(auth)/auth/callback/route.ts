import { verifyEmailToken, createHubSessionCookies, EMAIL_LINK_TYPES, type EmailLinkType } from '@pongpakbn/auth/hub';
import { hubAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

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
  const errorReason = rawType === 'recovery' ? 'reset' : 'confirm';
  // Every kind of email link is verified as what it is: a magic link or an invite must not be sent as a signup
  // confirmation. A type we do not know is refused instead of guessed.
  const type = EMAIL_LINK_TYPES.find((known): known is EmailLinkType => known === rawType);

  if (!hubAuth || !tokenHash || !type) return redirectResponse(`/auth/error/?reason=${errorReason}`);

  const tokens = await verifyEmailToken({ tokenHash, type, config: hubAuth });
  if (!tokens) return redirectResponse(`/auth/error/?reason=${errorReason}`);

  const cookies = createHubSessionCookies(hubAuth, tokens);
  return redirectResponse(type === 'recovery' ? '/reset-password/' : '/', cookies);
}
