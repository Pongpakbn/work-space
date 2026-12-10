import { describe, expect, it } from 'vitest';
import { defineHubAuth, defineProjectAuth, readHubAuthEnv, readProjectAuthEnv } from './index.js';
import { AuthConfigError } from '../core/errors.js';

const project = {
  projectId: 'vaultessed',
  appUrl: 'https://vaultessed.example.test',
  hubUrl: 'https://hub.example.test',
  issuerUrl: 'https://identity.example.test',
  clientId: 'client-1',
  clientSecret: 'super-secret',
};

function issuesOf(run: () => unknown): readonly string[] {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(AuthConfigError);
    return (error as AuthConfigError).issues;
  }
  throw new Error('expected a configuration error');
}

describe('defineProjectAuth', () => {
  it('returns a frozen config with safe defaults', () => {
    const config = defineProjectAuth(project);
    expect(config.configured).toBe(true);
    expect(config.protectedPaths).toEqual(['/']);
    expect(config.publicPaths).toEqual(['/auth', '/wds-workspace.json', '/api/health']);
    expect(config.access).toEqual({ kind: 'any-user' });
    expect(config.accessTokenMinutes).toBe(10);
    expect(Object.isFrozen(config)).toBe(true);
  });

  it('merges and deduplicates caller publicPaths with safe defaults', () => {
    const config = defineProjectAuth({ ...project, publicPaths: ['/api/health', '/docs'] });
    expect(config.publicPaths).toEqual(['/auth', '/wds-workspace.json', '/api/health', '/docs']);
  });

  it('accepts http only for localhost, 127.0.0.1 and [::1] with allowLocalhost', () => {
    const config = defineProjectAuth({
      ...project,
      appUrl: 'http://localhost:4000',
      hubUrl: 'http://127.0.0.1:4320',
      issuerUrl: 'http://[::1]:54321',
      allowLocalhost: true,
    });
    expect(config.appUrl).toBe('http://localhost:4000');
    expect(config.issuerUrl).toBe('http://[::1]:54321');
  });

  it('rejects http, paths, missing secrets and public secrets', () => {
    expect(issuesOf(() => defineProjectAuth({ ...project, appUrl: 'http://vaultessed.example.test' })).join(' ')).toContain('https');
    expect(issuesOf(() => defineProjectAuth({ ...project, hubUrl: 'https://hub.example.test/path' })).join(' ')).toContain('origin');
    expect(issuesOf(() => defineProjectAuth({ ...project, clientSecret: '' })).join(' ')).toContain('clientSecret');
    expect(issuesOf(() => defineProjectAuth({ ...project, clientSecret: 'NEXT_PUBLIC_leak' })).join(' ')).toContain('public');
    expect(issuesOf(() => defineProjectAuth({ ...project, projectId: 'Bad ID' })).join(' ')).toContain('projectId');
    expect(issuesOf(() => defineProjectAuth({ ...project, protectedPaths: [] })).join(' ')).toContain('protectedPaths');
  });

  it('keeps a user-id access policy', () => {
    const config = defineProjectAuth({ ...project, access: { kind: 'user-ids', userIds: ['u1', 'u2'] } });
    expect(config.access).toEqual({ kind: 'user-ids', userIds: ['u1', 'u2'] });
  });
});

describe('readProjectAuthEnv', () => {
  it('returns null when any required name is missing', () => {
    expect(readProjectAuthEnv({}, 'vaultessed')).toBeNull();
    expect(readProjectAuthEnv({ WDS_AUTH_APP_URL: project.appUrl }, 'vaultessed')).toBeNull();
  });

  it('reads the configured names and the optional allow-list', () => {
    const options = readProjectAuthEnv(
      {
        WDS_AUTH_APP_URL: project.appUrl,
        WDS_AUTH_HUB_URL: project.hubUrl,
        WDS_AUTH_ISSUER_URL: project.issuerUrl,
        WDS_AUTH_CLIENT_ID: project.clientId,
        WDS_AUTH_CLIENT_SECRET: project.clientSecret,
        WDS_AUTH_ALLOWED_USER_IDS: 'u1, u2',
        NODE_ENV: 'development',
      },
      'riphsa',
    );
    expect(options?.projectId).toBe('riphsa');
    expect(options?.access).toEqual({ kind: 'user-ids', userIds: ['u1', 'u2'] });
    expect(options?.allowLocalhost).toBe(true);
  });
});

describe('defineHubAuth', () => {
  const hub = {
    siteUrl: 'https://hub.example.test',
    issuerUrl: 'https://identity.example.test',
    publishableKey: 'pk',
  };

  it('is unconfigured without a service role key but still usable', () => {
    const config = defineHubAuth(hub);
    expect(config.configured).toBe(false);
    expect(config.projects).toEqual([]);
  });

  it('is configured when the service role key is present', () => {
    expect(defineHubAuth({ ...hub, serviceRoleKey: 'sk' }).configured).toBe(true);
  });

  it('rejects a missing publishable key and a non-https site', () => {
    expect(issuesOf(() => defineHubAuth({ ...hub, publishableKey: '' })).join(' ')).toContain('publishableKey');
    expect(issuesOf(() => defineHubAuth({ ...hub, siteUrl: 'http://hub.example.test' })).join(' ')).toContain('https');
  });
});

describe('readHubAuthEnv', () => {
  it('needs the site, issuer and publishable key', () => {
    expect(readHubAuthEnv({})).toBeNull();
    expect(readHubAuthEnv({ WDS_AUTH_SITE_URL: 'https://hub.example.test' })).toBeNull();
  });

  it('maps the hub names and marks local development', () => {
    const options = readHubAuthEnv({
      WDS_AUTH_SITE_URL: 'http://localhost:4320',
      NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'pk',
      SUPABASE_SERVICE_ROLE_KEY: 'sk',
      NODE_ENV: 'development',
    });
    expect(options).toMatchObject({ publishableKey: 'pk', serviceRoleKey: 'sk', allowLocalhost: true });
  });
});
