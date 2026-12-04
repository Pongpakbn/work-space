// Server-side helpers for projects that read the identity project's data with the user's token.
// The token stays in an httpOnly cookie; this client only ever uses it on the server.
export interface AuthedFetchOptions {
  baseUrl: string;
  accessToken: string;
  apikey?: string;
  fetch?: typeof fetch;
}

export function createAuthedFetch({ baseUrl, accessToken, apikey, fetch: fetchImpl = fetch }: AuthedFetchOptions) {
  return async (path: string, init: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${accessToken}`);
    if (apikey) headers.set('apikey', apikey);
    headers.set('accept', 'application/json');
    return fetchImpl(`${baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`, { ...init, headers });
  };
}
