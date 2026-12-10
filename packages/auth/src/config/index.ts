// Typed, validated configuration. Secrets are checked for presence only and never echoed in an error.
import { AuthConfigError } from '../core/errors.js';
import type { AccessPolicy } from '../core/policy.js';
import type { RegisteredProject } from '../core/types.js';

export interface ProjectAuthOptions {
  projectId: string;
  /** This project's origin, no trailing slash. Never taken from the Host header. */
  appUrl: string;
  /** The Workspace hub origin, no trailing slash. */
  hubUrl: string;
  /** Identity project URL, e.g. https://<ref>.supabase.co */
  issuerUrl: string;
  clientId: string;
  /** Server-only. Never NEXT_PUBLIC_. */
  clientSecret: string;
  protectedPaths?: readonly string[];
  publicPaths?: readonly string[];
  access?: AccessPolicy;
  /** Expose GET /auth/token for browser data reads. */
  browserToken?: boolean;
  /** Access token lifetime, used by the proxy's refresh window and the signed-out copy. */
  accessTokenMinutes?: number;
  /** Local development only. Never true in a production build. */
  allowLocalhost?: boolean;
}

export interface ProjectAuthConfig extends Required<Omit<ProjectAuthOptions, 'access'>> {
  access: AccessPolicy;
  configured: true;
}

export interface HubAuthOptions {
  siteUrl: string;
  issuerUrl: string;
  publishableKey: string;
  /** Service role, used only for the username-to-email lookup. */
  serviceRoleKey?: string;
  /** Reviewed registry entries; the only source of redirect URIs and project names. */
  projects?: readonly RegisteredProject[];
  accessTokenMinutes?: number;
  allowLocalhost?: boolean;
}

export interface HubAuthConfig extends Required<Omit<HubAuthOptions, 'serviceRoleKey'>> {
  serviceRoleKey: string;
  configured: boolean;
}

function parseOrigin(value: string, name: string, allowLocalhost: boolean, issues: string[]): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    issues.push(`${name} must be an absolute URL`);
    return null;
  }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (url.protocol !== 'https:' && !(allowLocalhost && local && url.protocol === 'http:')) {
    issues.push(`${name} must use https${allowLocalhost ? ' (http is allowed for localhost)' : ''}`);
    return null;
  }
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    issues.push(`${name} must be an origin without a path, query or fragment`);
    return null;
  }
  return url.origin;
}

function hasValue(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Always kept public so SSO callbacks, registry manifests and health probes never 307-redirect to login. */
export const DEFAULT_PUBLIC_PATHS: readonly string[] = Object.freeze(['/auth', '/wds-workspace.json', '/api/health']);

export function defineProjectAuth(options: ProjectAuthOptions): ProjectAuthConfig {
  const issues: string[] = [];
  const allowLocalhost = options.allowLocalhost === true;

  if (!hasValue(options.projectId) || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(options.projectId)) {
    issues.push('projectId must be kebab-case');
  }
  const appUrl = parseOrigin(options.appUrl, 'appUrl', allowLocalhost, issues);
  const hubUrl = parseOrigin(options.hubUrl, 'hubUrl', allowLocalhost, issues);
  const issuerUrl = parseOrigin(options.issuerUrl, 'issuerUrl', allowLocalhost, issues);

  if (!hasValue(options.clientId)) issues.push('clientId is required');
  if (!hasValue(options.clientSecret)) issues.push('clientSecret is required');
  if (hasValue(options.clientSecret) && options.clientSecret.startsWith('NEXT_PUBLIC_')) {
    issues.push('clientSecret must not be a public variable');
  }
  if (options.access?.kind === 'user-ids' && !Array.isArray(options.access.userIds)) {
    issues.push('access.userIds must be an array');
  }

  const access: AccessPolicy = options.access ?? { kind: 'any-user' };
  const protectedPaths = options.protectedPaths ?? ['/'];
  if (protectedPaths.length === 0) issues.push('protectedPaths must not be empty');

  if (issues.length > 0 || !appUrl || !hubUrl || !issuerUrl) {
    throw new AuthConfigError(issues.length > 0 ? issues : ['configuration is incomplete']);
  }

  const publicPaths = Array.from(new Set([...DEFAULT_PUBLIC_PATHS, ...(options.publicPaths ?? [])]));

  return Object.freeze({
    projectId: options.projectId,
    appUrl,
    hubUrl,
    issuerUrl,
    clientId: options.clientId,
    clientSecret: options.clientSecret,
    protectedPaths: Object.freeze([...protectedPaths]),
    publicPaths: Object.freeze(publicPaths),
    access: Object.freeze(access) as AccessPolicy,
    browserToken: options.browserToken === true,
    accessTokenMinutes: options.accessTokenMinutes ?? 10,
    allowLocalhost,
    configured: true as const,
  });
}

export function defineHubAuth(options: HubAuthOptions): HubAuthConfig {
  const issues: string[] = [];
  const allowLocalhost = options.allowLocalhost === true;
  const siteUrl = parseOrigin(options.siteUrl, 'siteUrl', allowLocalhost, issues);
  const issuerUrl = parseOrigin(options.issuerUrl, 'issuerUrl', allowLocalhost, issues);
  if (!hasValue(options.publishableKey)) issues.push('publishableKey is required');
  if (issues.length > 0 || !siteUrl || !issuerUrl) {
    throw new AuthConfigError(issues.length > 0 ? issues : ['configuration is incomplete']);
  }

  const projects = (options.projects ?? []).map((project) => Object.freeze({ ...project }));
  return Object.freeze({
    siteUrl,
    issuerUrl,
    publishableKey: options.publishableKey,
    serviceRoleKey: options.serviceRoleKey ?? '',
    projects: Object.freeze(projects),
    accessTokenMinutes: options.accessTokenMinutes ?? 10,
    allowLocalhost,
    configured: hasValue(options.serviceRoleKey),
  });
}

/** Read names from env without throwing: a missing hub configuration keeps the catalogue usable. */
export function readHubAuthEnv(env: Record<string, string | undefined> = {}): HubAuthOptions | null {
  const siteUrl = env.WDS_AUTH_SITE_URL;
  const issuerUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!siteUrl || !issuerUrl || !publishableKey) return null;
  return {
    siteUrl,
    issuerUrl,
    publishableKey,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    allowLocalhost: env.NODE_ENV !== 'production',
  };
}

export function readProjectAuthEnv(env: Record<string, string | undefined>, projectId: string): ProjectAuthOptions | null {
  const appUrl = env.WDS_AUTH_APP_URL;
  const hubUrl = env.WDS_AUTH_HUB_URL;
  const issuerUrl = env.WDS_AUTH_ISSUER_URL;
  const clientId = env.WDS_AUTH_CLIENT_ID;
  const clientSecret = env.WDS_AUTH_CLIENT_SECRET;
  if (!appUrl || !hubUrl || !issuerUrl || !clientId || !clientSecret) return null;
  const allowedUserIds = env.WDS_AUTH_ALLOWED_USER_IDS?.split(',').map((id) => id.trim()).filter(Boolean);
  return {
    projectId,
    appUrl,
    hubUrl,
    issuerUrl,
    clientId,
    clientSecret,
    access: allowedUserIds ? { kind: 'user-ids', userIds: allowedUserIds } : { kind: 'any-user' },
    allowLocalhost: env.NODE_ENV !== 'production',
  };
}
