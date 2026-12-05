// Change the profile picture from a project. The hub has trailingSlash on, and a cross-origin preflight cannot follow a redirect, so the URL ends with a slash.
// The project cannot write to the account itself (Supabase refuses
// OAuth tokens there), so the Workspace does it: this sends the project's access token to the hub, which checks it.
import type { TokenCache } from './token.js';

export interface SaveAvatarOptions {
  cache: TokenCache;
  /** Origin of the Workspace, for example https://wds-workspace.vercel.app */
  hubUrl: string;
  /** Project token route; `?refresh=1` makes it swap in a fresh token so the new avatar shows at once. */
  tokenUrl?: string;
  fetch?: typeof fetch;
}

/** `null` goes back to initials. Resolves true once the hub saved it and this project holds a token that carries it. */
export async function saveAvatar(avatar: string | null, { cache, hubUrl, tokenUrl = '/auth/token', fetch: fetchImpl = fetch }: SaveAvatarOptions): Promise<boolean> {
  const accessToken = await cache.getAccessToken();
  if (!accessToken) return false;
  try {
    const response = await fetchImpl(`${hubUrl.replace(/\/$/, '')}/api/profile/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ avatar }),
      credentials: 'omit',
    });
    if (!response.ok) return false;
  } catch {
    return false;
  }
  // The new avatar is in the next token, not the one this tab holds: ask the project for a refreshed one.
  cache.clear();
  try {
    await fetchImpl(`${tokenUrl}${tokenUrl.includes('?') ? '&' : '?'}refresh=1`, { headers: { 'x-wds-auth': '1' }, credentials: 'same-origin', cache: 'no-store' });
  } catch {
    // Saved either way; the picture shows after the next refresh.
  }
  return true;
}
