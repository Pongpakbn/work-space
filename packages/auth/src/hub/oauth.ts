// The Supabase OAuth 2.1 authorization endpoints the hub consent page needs. The hub holds the user's
// session, so these calls carry the hub access token, never a client secret. Endpoint shapes are isolated
// here so spike T0 can adjust them without touching the consent page.
import type { HubAuthConfig } from '../config/index.js';

/**
 * `pending`: the user has not approved this client yet; the hub validates it and then approves.
 * `approved`: GoTrue remembers an earlier approval and already returned the callback URL with the code.
 */
export type AuthorizationDetails =
  | { kind: 'pending'; authorizationId: string; clientId: string; redirectUri: string; scope?: string }
  | { kind: 'approved'; authorizationId: string; redirectUrl: string };

export interface OAuthDeps {
  fetch?: typeof fetch;
}

function base(config: HubAuthConfig): string {
  return config.issuerUrl.replace(/\/$/, '');
}

function headers(config: HubAuthConfig, accessToken: string): Headers {
  return new Headers({
    apikey: config.publishableKey,
    authorization: `Bearer ${accessToken}`,
    accept: 'application/json',
  });
}

/** Read the pending authorization so the hub can validate its client and redirect URI. */
export async function getAuthorizationDetails(input: {
  config: HubAuthConfig;
  accessToken: string;
  authorizationId: string;
  fetch?: typeof fetch;
}): Promise<AuthorizationDetails | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}`, {
      headers: headers(input.config, input.accessToken),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      authorization_id?: string;
      redirect_url?: string;
      redirect_uri?: string;
      client?: { id?: string };
      scope?: string;
    };
    const authorizationId = body.authorization_id ?? input.authorizationId;
    if (typeof body.redirect_url === 'string') return { kind: 'approved', authorizationId, redirectUrl: body.redirect_url };
    if (!body.client?.id || !body.redirect_uri) return null;
    return { kind: 'pending', authorizationId, clientId: body.client.id, redirectUri: body.redirect_uri, scope: body.scope };
  } catch {
    return null;
  }
}

/** Approve a validated authorization; the provider returns the exact callback URL to redirect to. */
export async function approveAuthorization(input: {
  config: HubAuthConfig;
  accessToken: string;
  authorizationId: string;
  fetch?: typeof fetch;
}): Promise<string | null> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}/consent`, {
      method: 'POST',
      headers: new Headers({ ...Object.fromEntries(headers(input.config, input.accessToken)), 'content-type': 'application/json' }),
      body: JSON.stringify({ action: 'approve' }),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { redirect_url?: string };
    return typeof body.redirect_url === 'string' ? body.redirect_url : null;
  } catch {
    return null;
  }
}

export async function denyAuthorization(input: {
  config: HubAuthConfig;
  accessToken: string;
  authorizationId: string;
  fetch?: typeof fetch;
}): Promise<boolean> {
  const fetchImpl = input.fetch ?? fetch;
  try {
    const response = await fetchImpl(`${base(input.config)}/auth/v1/oauth/authorizations/${encodeURIComponent(input.authorizationId)}/consent`, {
      method: 'POST',
      headers: new Headers({ ...Object.fromEntries(headers(input.config, input.accessToken)), 'content-type': 'application/json' }),
      body: JSON.stringify({ action: 'deny' }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
