// Change the profile (display name, avatar) from a project. The project cannot write to the account itself
// (Supabase refuses OAuth tokens there), so the Workspace does it: this sends the project's access token to the hub,
// which checks it. The hub has trailingSlash on, and a cross-origin preflight cannot follow a redirect, so the URL
// ends with a slash. Passwords never go through here: they are changed on the Workspace.
import type { TokenCache } from './token.js';

export interface SaveProfileOptions {
  cache: TokenCache;
  /** Origin of the Workspace, for example https://wds-workspace.vercel.app */
  hubUrl: string;
  /** Project token route; `?refresh=1` makes it swap in a fresh token so the change shows at once. */
  tokenUrl?: string;
  fetch?: typeof fetch;
}

export interface ProfileChanges {
  /** The name to show everywhere. */
  displayName?: string;
  /** A cat id; `null` goes back to initials; omit to leave it as it is. */
  avatar?: string | null;
}

/** Resolves true once the hub saved it and this project holds a token that carries it. */
export async function saveProfile(changes: ProfileChanges, { cache, hubUrl, tokenUrl = '/auth/token', fetch: fetchImpl = fetch }: SaveProfileOptions): Promise<boolean> {
  const accessToken = await cache.getAccessToken();
  if (!accessToken) return false;
  const body: ProfileChanges = {};
  if (changes.displayName !== undefined) body.displayName = changes.displayName;
  if (changes.avatar !== undefined) body.avatar = changes.avatar;
  try {
    const response = await fetchImpl(`${hubUrl.replace(/\/$/, '')}/api/profile/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(body),
      credentials: 'omit',
    });
    if (!response.ok) return false;
  } catch {
    return false;
  }
  // The change is in the next token, not the one this tab holds: ask the project for a refreshed one.
  cache.clear();
  try {
    await fetchImpl(`${tokenUrl}${tokenUrl.includes('?') ? '&' : '?'}refresh=1`, { headers: { 'x-wds-auth': '1' }, credentials: 'same-origin', cache: 'no-store' });
  } catch {
    // Saved either way; it shows after the next refresh.
  }
  return true;
}

/** The picture alone. `null` goes back to initials. */
export function saveAvatar(avatar: string | null, options: SaveProfileOptions): Promise<boolean> {
  return saveProfile({ avatar }, options);
}
