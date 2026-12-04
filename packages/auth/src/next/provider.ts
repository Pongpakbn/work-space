// The identity provider's token endpoints, over plain fetch so the package needs no SDK at runtime.
import { utf8 } from '../core/crypto.js';

export interface TokenSet {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresIn: number;
  tokenType: string;
}

export interface ProviderDeps {
  fetch?: typeof fetch;
}

export class ProviderError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string) {
    super(`Identity provider rejected the request (${status}${code ? `, ${code}` : ''})`);
    this.name = 'ProviderError';
    this.status = status;
    this.code = code;
  }
}

function basicAuth(clientId: string, clientSecret: string): string {
  const bytes = utf8(`${clientId}:${clientSecret}`);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `Basic ${btoa(binary)}`;
}

async function tokenRequest(issuerUrl: string, body: URLSearchParams, clientId: string, clientSecret: string, fetchImpl: typeof fetch): Promise<TokenSet> {
  const response = await fetchImpl(`${issuerUrl.replace(/\/$/, '')}/auth/v1/oauth/token`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      accept: 'application/json',
      authorization: basicAuth(clientId, clientSecret),
    },
    body,
  });
  if (!response.ok) {
    let code = '';
    try {
      const error = (await response.json()) as { error?: string; error_code?: string };
      code = error.error_code ?? error.error ?? '';
    } catch {
      // A non-JSON body is not echoed.
    }
    throw new ProviderError(response.status, code);
  }
  const json = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    id_token?: string;
    expires_in?: number;
    token_type?: string;
  };
  if (!json.access_token) throw new ProviderError(502, 'missing_access_token');
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    idToken: json.id_token,
    expiresIn: typeof json.expires_in === 'number' ? json.expires_in : 600,
    tokenType: json.token_type ?? 'Bearer',
  };
}

export function exchangeAuthorizationCode(input: {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  fetch?: typeof fetch;
}): Promise<TokenSet> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirectUri,
    code_verifier: input.codeVerifier,
  });
  return tokenRequest(input.issuerUrl, body, input.clientId, input.clientSecret, input.fetch ?? fetch);
}

export function refreshAccessToken(input: {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetch?: typeof fetch;
}): Promise<TokenSet> {
  const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: input.refreshToken });
  return tokenRequest(input.issuerUrl, body, input.clientId, input.clientSecret, input.fetch ?? fetch);
}

/** Global sign-out revokes every session of this user: the hub and all projects. */
export async function revokeAllSessions(input: { issuerUrl: string; accessToken: string; fetch?: typeof fetch }): Promise<boolean> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.issuerUrl.replace(/\/$/, '')}/auth/v1/logout?scope=global`, {
      method: 'POST',
      headers: { authorization: `Bearer ${input.accessToken}`, accept: 'application/json' },
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function fetchProviderUser(input: { issuerUrl: string; publishableKey: string; accessToken: string; fetch?: typeof fetch }): Promise<{ id: string; email?: string } | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${input.issuerUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { authorization: `Bearer ${input.accessToken}`, apikey: input.publishableKey, accept: 'application/json' },
    });
    if (!response.ok) return null;
    const user = (await response.json()) as { id?: string; email?: string };
    return user.id ? { id: user.id, email: user.email } : null;
  } catch {
    return null;
  }
}
