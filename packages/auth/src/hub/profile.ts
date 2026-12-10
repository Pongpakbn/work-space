// Change the profile (display name, avatar) from a project.
//
// Supabase refuses to let an OAuth access token edit the account (PUT /user answers 403), so a project cannot
// save the profile itself. It sends its access token here instead. The hub checks the token, then writes
// the fields with its own admin key, for the token's owner only. Nothing but the display name and the avatar id
// can be written; the avatar must be one of the ids the caller lists as valid. A password is never accepted here.
import { matchReturnOrigin } from '../core/redirect.js';
import { validateDisplayName } from '../core/validation.js';
import { verifyJwt, type JwtVerifyOptions } from '../next/jwt.js';
import type { HubAuthConfig } from '../config/index.js';
import { findClientByClientId, type AuthClient } from './allow-list.js';

export interface AvatarRequestDeps {
  clients: readonly AuthClient[];
  config: HubAuthConfig;
  /** True for an avatar id the catalogue offers (the hub passes isCatAvatarId). */
  isAvatarId(value: unknown): boolean;
  fetch?: typeof fetch;
  /** Tests replace token verification; production leaves it out. */
  verify?(token: string): Promise<{ sub: string; client_id?: string } | null>;
}

const MAX_BODY_BYTES = 1024;

function corsHeaders(origin: string | null): Record<string, string> {
  return origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : { vary: 'Origin' };
}

function reply(status: number, body: unknown, origin: string | null): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...corsHeaders(origin) },
  });
}

/** The caller's origin when it is a registered project origin (exact match, https unless allowLocalhost), otherwise null. */
function registeredOrigin(request: Request, clients: readonly AuthClient[], allowLocalhost: boolean): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  return clients.some((client) => matchReturnOrigin(origin, client.returnOrigins, { allowLocalhost })) ? origin : null;
}

export async function handleAvatarRequest(request: Request, deps: AvatarRequestDeps): Promise<Response> {
  const allowLocalhost = deps.config.allowLocalhost === true;
  const origin = registeredOrigin(request, deps.clients, allowLocalhost);

  if (request.method === 'OPTIONS') {
    if (!origin) return new Response(null, { status: 403 });
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders(origin), 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '600' },
    });
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST, OPTIONS' } });
  // A browser always sends Origin on a cross-origin POST. Without a registered one, refuse before touching the token.
  if (!origin) return reply(403, { error: 'forbidden' }, null);
  if (!deps.config.serviceRoleKey) return reply(503, { error: 'unavailable' }, origin);

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return reply(401, { error: 'unauthenticated' }, origin);

  let claims: { sub: string; client_id?: string } | null;
  if (deps.verify) {
    claims = await deps.verify(token);
  } else {
    const options: JwtVerifyOptions = { issuerUrl: deps.config.issuerUrl, fetch: deps.fetch };
    const result = await verifyJwt(token, options);
    if (!result.valid && result.reason === 'jwks_unavailable') return reply(503, { error: 'unavailable' }, origin);
    claims = result.valid ? result.claims : null;
  }
  if (!claims?.sub) return reply(401, { error: 'unauthenticated' }, origin);

  // The token must belong to a registered project, and that project must be the page that is calling.
  const client = findClientByClientId(deps.clients, claims.client_id);
  if (!client || !matchReturnOrigin(origin, client.returnOrigins, { allowLocalhost })) return reply(403, { error: 'forbidden' }, origin);

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return reply(413, { error: 'too_large' }, origin);
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return reply(413, { error: 'too_large' }, origin);
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: 'invalid' }, origin);
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return reply(400, { error: 'invalid' }, origin);
  // Only these two keys are ever read; anything else in the body (a password, an email) is ignored.
  const { avatar, displayName } = body as { avatar?: unknown; displayName?: unknown };
  const metadata: { avatar?: string | null; display_name?: string } = {};
  if (avatar !== undefined) {
    if (avatar !== null && !(typeof avatar === 'string' && deps.isAvatarId(avatar))) return reply(400, { error: 'invalid_avatar' }, origin);
    metadata.avatar = avatar;
  }
  if (displayName !== undefined) {
    if (typeof displayName !== 'string' || validateDisplayName(displayName)) return reply(400, { error: 'invalid_display_name' }, origin);
    metadata.display_name = displayName.trim();
  }
  if (Object.keys(metadata).length === 0) return reply(400, { error: 'invalid' }, origin);

  const fetchImpl = deps.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${deps.config.issuerUrl.replace(/\/$/, '')}/auth/v1/admin/users/${encodeURIComponent(claims.sub)}`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        apikey: deps.config.serviceRoleKey,
        authorization: `Bearer ${deps.config.serviceRoleKey}`,
      },
      body: JSON.stringify({ user_metadata: metadata }),
    });
    if (!response.ok) return reply(502, { error: 'failed' }, origin);
  } catch {
    return reply(502, { error: 'failed' }, origin);
  }
  return reply(200, { ...(metadata.avatar !== undefined ? { avatar: metadata.avatar } : {}), ...(metadata.display_name !== undefined ? { displayName: metadata.display_name } : {}) }, origin);
}

export const handleProfileRequest = handleAvatarRequest;
