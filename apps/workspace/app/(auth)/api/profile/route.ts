import { handleAvatarRequest } from '@pongpakbn/auth/hub';
import { isCatAvatarId } from '@pongpakbn/cat-avatars';
import { authClients, hubAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Lets a registered project change the signed-in person's cat avatar. Supabase does not let a project's OAuth token
// edit the account, so the project sends its token here and the hub saves the avatar for that token's owner.
// Checks, in order: the caller's origin is a registered project; the token is valid; the token was issued to the
// project at that origin; the avatar is one of the catalogue's ids. See packages/auth/src/hub/profile.ts.
function handle(request: Request): Promise<Response> | Response {
  if (!hubAuth) return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  return handleAvatarRequest(request, { clients: authClients, config: hubAuth, isAvatarId: isCatAvatarId });
}

export const POST = handle;
export const OPTIONS = handle;
