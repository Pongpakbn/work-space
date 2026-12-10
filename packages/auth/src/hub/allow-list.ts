// The hub's redirect allow-list. It is built from reviewed registry data, never from a project's
// public manifest and never from anything in the request except the exact client id and redirect URI
// that the provider already validated.
import { matchRedirectUri, matchReturnOrigin, normalizeRedirectUri, type RedirectMatchOptions } from '../core/redirect.js';
import type { RegisteredProject } from '../core/types.js';

export interface AuthClient {
  projectId: string;
  name: string;
  clientId: string;
  redirectUris: readonly string[];
  returnOrigins: readonly string[];
}

export type ConsentDecision =
  | { approved: true; client: AuthClient; redirectUri: string }
  | { approved: false; reason: 'unknown_client' | 'redirect_mismatch' | 'invalid_request' };

export function buildAllowList(entries: readonly AuthClient[], options: RedirectMatchOptions = {}): readonly AuthClient[] {
  return Object.freeze(
    entries.map((entry) =>
      Object.freeze({
        projectId: entry.projectId,
        name: entry.name,
        clientId: entry.clientId,
        redirectUris: Object.freeze(entry.redirectUris.map((uri) => normalizeRedirectUri(uri, options) ?? uri)),
        returnOrigins: Object.freeze([...entry.returnOrigins]),
      }),
    ),
  );
}

export function findClientByClientId(clients: readonly AuthClient[], clientId: unknown): AuthClient | null {
  if (typeof clientId !== 'string' || clientId.length === 0) return null;
  return clients.find((client) => client.clientId === clientId) ?? null;
}

/** A project may be approved only when the client is registered and the URI is one of its exact URIs. */
export function decideConsent(input: { clientId: unknown; redirectUri: unknown; clients: readonly AuthClient[]; allowLocalhost?: boolean }): ConsentDecision {
  const client = findClientByClientId(input.clients, input.clientId);
  if (!client) return { approved: false, reason: 'unknown_client' };
  const options = { allowLocalhost: input.allowLocalhost === true };
  const redirectUri = normalizeRedirectUri(input.redirectUri, options);
  if (!redirectUri || !matchRedirectUri(redirectUri, client.redirectUris, options)) {
    return { approved: false, reason: 'redirect_mismatch' };
  }
  return { approved: true, client, redirectUri };
}

/**
 * An authorization that GoTrue already approved comes back as a full callback URL (with code and state).
 * It may be followed only when its origin and path equal a registered redirect URI of some client.
 */
export function decideRedirect(input: { redirectUrl: unknown; clients: readonly AuthClient[]; allowLocalhost?: boolean }): ConsentDecision {
  if (typeof input.redirectUrl !== 'string' || input.redirectUrl.length > 4096) return { approved: false, reason: 'invalid_request' };
  let url: URL;
  try {
    url = new URL(input.redirectUrl);
  } catch {
    return { approved: false, reason: 'invalid_request' };
  }
  const options = { allowLocalhost: input.allowLocalhost === true };
  const redirectUri = normalizeRedirectUri(`${url.origin}${url.pathname}`, options);
  if (!redirectUri) return { approved: false, reason: 'redirect_mismatch' };
  const client = input.clients.find((entry) => matchRedirectUri(redirectUri, entry.redirectUris, options));
  return client ? { approved: true, client, redirectUri } : { approved: false, reason: 'redirect_mismatch' };
}

/** `/logged-out?return=` shows a project link only for an exact registered origin. */
export function findReturnProject(
  returnOrigin: unknown,
  clients: readonly AuthClient[],
  options: RedirectMatchOptions = {},
): { projectId: string; name: string; origin: string } | null {
  for (const client of clients) {
    if (matchReturnOrigin(returnOrigin, client.returnOrigins, options)) {
      const origin = new URL(returnOrigin as string).origin;
      return { projectId: client.projectId, name: client.name, origin };
    }
  }
  return null;
}

export function clientsFromRegistry(projects: readonly RegisteredProject[], clientIds: Readonly<Record<string, string>>): AuthClient[] {
  return projects
    .map((project) => ({
      projectId: project.id,
      name: project.name,
      clientId: clientIds[project.id] ?? '',
      redirectUris: [project.redirectUri],
      returnOrigins: [project.returnOrigin],
    }))
    .filter((client) => client.clientId.length > 0);
}
