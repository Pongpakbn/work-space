// Read the hub session in a server component, route handler or action. The cookie header comes from Next, not from a
// request URL, so the origin used for the synthetic Request never matters.
import { cookies, headers } from 'next/headers';
import {
  createHubSessionCookies,
  getHubSession,
  readHubSessionCookies,
  refreshHubSession,
  type HubSession,
} from '@pongpakbn/auth/hub';
import { hubAuth } from './auth';

export interface ParsedSetCookie {
  name: string;
  value: string;
  options: Record<string, unknown>;
}

/** Parse one serialized Set-Cookie header into `{ name, value, options }`, decoding the value so Next does not double-encode it. */
export function parseSetCookie(header: string): ParsedSetCookie | null {
  const [pair, ...attributes] = header.split(';');
  const index = pair.indexOf('=');
  if (index <= 0) return null;
  const name = pair.slice(0, index).trim();
  const rawValue = pair.slice(index + 1).trim();
  let value = rawValue;
  try {
    value = decodeURIComponent(rawValue);
  } catch {
    value = rawValue;
  }
  const options: Record<string, unknown> = {};
  for (const attribute of attributes) {
    const [rawKey, rawAttrValue = ''] = attribute.split('=');
    const key = rawKey.trim().toLowerCase();
    if (key === 'path') options.path = rawAttrValue.trim();
    else if (key === 'max-age') options.maxAge = Number(rawAttrValue);
    else if (key === 'samesite') options.sameSite = rawAttrValue.trim().toLowerCase();
    else if (key === 'secure') options.secure = true;
    else if (key === 'httponly') options.httpOnly = true;
  }
  return { name, value, options };
}

/** Parse the package's serialized Set-Cookie strings into Next's cookie jar. */
export async function applySetCookies(values: readonly string[]): Promise<void> {
  const jar = await cookies();
  for (const value of values) {
    const parsed = parseSetCookie(value);
    if (!parsed) continue;
    jar.set(parsed.name, parsed.value, parsed.options);
  }
}

async function syntheticRequest(): Promise<Request | null> {
  if (!hubAuth) return null;
  const headerList = await headers();
  const cookie = headerList.get('cookie') ?? '';
  if (!cookie) return null;
  return new Request(`${hubAuth.siteUrl}/`, { headers: { cookie } });
}

/** Read the current hub session without mutating cookies (safe in Server Components). */
export async function currentHubSession(): Promise<HubSession | null> {
  if (!hubAuth) return null;
  const request = await syntheticRequest();
  if (!request) return null;
  return getHubSession(request, hubAuth);
}

/**
 * Read the hub session in a Route Handler or Server Action, refreshing with `__Host-wds-hub-rt` when the short-lived
 * access cookie has expired. Set `persist: false` in Route Handlers to attach the returned `cookies` directly on the
 * Response instead of calling `cookies().set()`.
 */
export async function currentHubSessionWithRefresh({ persist = true }: { persist?: boolean } = {}): Promise<{
  session: HubSession | null;
  cookies: string[];
}> {
  if (!hubAuth) return { session: null, cookies: [] };
  const request = await syntheticRequest();
  if (!request) return { session: null, cookies: [] };

  const current = await getHubSession(request, hubAuth);
  if (current) return { session: current, cookies: [] };

  const { refreshToken } = readHubSessionCookies(request, hubAuth);
  if (!refreshToken) return { session: null, cookies: [] };

  const refreshed = await refreshHubSession({ refreshToken, config: hubAuth });
  if (!refreshed) return { session: null, cookies: [] };

  const rotated = createHubSessionCookies(hubAuth, refreshed);
  if (persist) await applySetCookies(rotated);

  return {
    session: {
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? refreshToken,
      expiresAt: Date.now() + refreshed.expiresIn * 1000,
      user: refreshed.user,
    },
    cookies: rotated,
  };
}

/** Force-refresh the hub session cookie (for example after a profile edit so the new JWT claims show immediately). */
export async function refreshCurrentHubSession(refreshToken?: string): Promise<boolean> {
  if (!hubAuth) return false;
  let token = refreshToken;
  if (!token) {
    const request = await syntheticRequest();
    if (!request) return false;
    token = readHubSessionCookies(request, hubAuth).refreshToken;
  }
  if (!token) return false;
  const refreshed = await refreshHubSession({ refreshToken: token, config: hubAuth });
  if (!refreshed) return false;
  await applySetCookies(createHubSessionCookies(hubAuth, refreshed));
  return true;
}
