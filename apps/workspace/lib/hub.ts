// Read the hub session in a server component or action. The cookie header comes from Next, not from a
// request URL, so the origin used for the synthetic Request never matters.
import { headers } from 'next/headers';
import { cookies } from 'next/headers';
import { getHubSession, type HubSession } from '@pongpakbn/auth/hub';
import { hubAuth } from './auth';

/** Parse the package's serialized Set-Cookie strings into Next's cookie jar. */
export async function applySetCookies(values: readonly string[]): Promise<void> {
  const jar = await cookies();
  for (const value of values) {
    const [pair, ...attributes] = value.split(';');
    const index = pair.indexOf('=');
    const name = pair.slice(0, index).trim();
    const cookieValue = pair.slice(index + 1).trim();
    const options: Record<string, unknown> = {};
    for (const attribute of attributes) {
      const [rawKey, rawValue = ''] = attribute.split('=');
      const key = rawKey.trim().toLowerCase();
      if (key === 'path') options.path = rawValue.trim();
      else if (key === 'max-age') options.maxAge = Number(rawValue);
      else if (key === 'samesite') options.sameSite = rawValue.trim().toLowerCase();
      else if (key === 'secure') options.secure = true;
      else if (key === 'httponly') options.httpOnly = true;
    }
    jar.set(name, cookieValue, options);
  }
}


export async function currentHubSession(): Promise<HubSession | null> {
  if (!hubAuth) return null;
  const headerList = await headers();
  const cookie = headerList.get('cookie') ?? '';
  if (!cookie) return null;
  const request = new Request(`${hubAuth.siteUrl}/`, { headers: { cookie } });
  return getHubSession(request, hubAuth);
}
