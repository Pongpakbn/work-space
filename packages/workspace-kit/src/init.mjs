import path from 'node:path';
import { isValidKebabId, isValidSiteUrl, writeFileSafe } from './shared.mjs';
import { renderAgentsMd, renderClaudeMd } from './sync-rules.mjs';

export const AUTH_MODES = Object.freeze(['sso', 'none']);

function titleFromId(id) {
  return id
    .split('-')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}

function stripTrailingSlash(url) {
  return url.replace(/\/+$/, '');
}

export function initProject({
  dir = process.cwd(),
  id = 'my-workspace-app',
  name,
  origin,
  force = false,
  auth = 'sso',
} = {}) {
  if (!AUTH_MODES.includes(auth)) {
    throw new Error(`Invalid --auth "${auth}": must be one of ${AUTH_MODES.join(', ')}`);
  }
  const sso = auth === 'sso';
  const checkCommand = sso ? 'wds-check' : 'wds-check --allow-no-auth';

  if (!isValidKebabId(id)) {
    throw new Error(`Invalid --id "${id}": must be kebab-case (^[a-z0-9][a-z0-9-]{0,63}$)`);
  }

  const resolvedOrigin = stripTrailingSlash(origin || `https://${id}.example.com`);
  if (!isValidSiteUrl(resolvedOrigin)) {
    throw new Error(`Invalid --origin "${resolvedOrigin}": must start with https:// or http://localhost`);
  }

  const displayName = name || titleFromId(id);
  const rootDir = path.resolve(dir);
  const today = new Date().toISOString().slice(0, 10);

  const files = {
    '.npmrc': `@pongpakbn:registry=https://npm.pkg.github.com\n`,

    '.mise.toml': `[tools]\nnode = "24"\nnpm = "11"\n`,

    'package.json': `${JSON.stringify(
      {
        name: `@pongpakbn/${id}`,
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          dev: 'next dev',
          build: 'next build',
          start: 'next start',
          lint: 'eslint .',
          'lint:css': 'stylelint "src/**/*.css"',
          typecheck: 'tsc --noEmit',
          'wds:manifest': 'wds-manifest',
          'wds:check': checkCommand,
          'wds:sync-rules': 'wds-sync-rules',
        },
        dependencies: {
          '@pongpakbn/app-core': '^0.1.0',
          ...(sso ? { '@pongpakbn/auth': '^0.19.10' } : {}),
          '@pongpakbn/fonts': '0.23.2',
          '@pongpakbn/icons': '0.23.2',
          '@pongpakbn/themes': '0.23.2',
          '@pongpakbn/tokens': '0.23.2',
          '@pongpakbn/ui': '0.23.2',
          next: '^16.0.0',
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'server-only': '^0.0.1',
        },
        devDependencies: {
          '@pongpakbn/eslint-config': '^0.1.0',
          '@pongpakbn/eslint-plugin': '^0.3.0',
          '@pongpakbn/prettier-config': '^0.1.0',
          '@pongpakbn/stylelint-config': '^0.2.0',
          '@pongpakbn/tsconfig': '^0.1.0',
          '@pongpakbn/workspace-kit': '^0.1.0',
          eslint: '^9.0.0',
          stylelint: '^16.0.0',
          tailwindcss: '^4.1.0',
          typescript: '^5.9.3',
        },
        prettier: '@pongpakbn/prettier-config',
      },
      null,
      2,
    )}\n`,

    'tsconfig.json': `${JSON.stringify(
      {
        extends: '@pongpakbn/tsconfig/nextjs.json',
        compilerOptions: {
          paths: {
            '@/*': ['./src/*'],
          },
        },
        include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
        exclude: ['node_modules'],
      },
      null,
      2,
    )}\n`,

    'eslint.config.mjs': `import { next } from '@pongpakbn/eslint-config';\n\nexport default [...next];\n`,

    'stylelint.config.mjs': `export default {\n  extends: ['@pongpakbn/stylelint-config'],\n};\n`,

    'next.config.mjs': `import { withWdsConfig } from '@pongpakbn/app-core/next-config';\n\nexport default withWdsConfig({\n  reactStrictMode: true,\n});\n`,

    'lefthook.yml': `pre-commit:
  parallel: true
  commands:
    wds-check:
      run: npx ${checkCommand}
    eslint:
      glob: "*.{js,jsx,ts,tsx,mjs}"
      run: npx eslint {staged_files}
    stylelint:
      glob: "*.css"
      run: npx stylelint {staged_files}
    typecheck:
      run: npx tsc --noEmit
`,

    'AGENTS.md': renderAgentsMd(),

    'CLAUDE.md': renderClaudeMd(),

    '.env.example': `# Public application name
NEXT_PUBLIC_APP_NAME=${displayName}

${
      sso
        ? `# Workspace SSO configuration (never commit real secrets)
WDS_AUTH_APP_URL=${resolvedOrigin}
WDS_AUTH_HUB_URL=https://workspace.example.com
WDS_AUTH_ISSUER_URL=https://identity.example.com
WDS_AUTH_CLIENT_ID=
WDS_AUTH_CLIENT_SECRET=
`
        : `# Local development only (wds-init --auth none): there is no sign-in.
# Every request acts as this single user. Remove this mode before deploying.
DEV_USER_ID=00000000-0000-0000-0000-000000000001
`
    }`,

    'wds-workspace.config.json': `${JSON.stringify(
      {
        id,
        name: displayName,
        description: `${displayName} Workspace application`,
        icon: 'box',
        brand: 'default',
        links: {
          app: `${resolvedOrigin}/`,
        },
        healthUrl: `${resolvedOrigin}/api/health`,
        project: {
          lang: 'en',
          summary: `${displayName} built on Workspace SSO and the Workspace Design System.`,
        },
      },
      null,
      2,
    )}\n`,

    'src/app/globals.css': `@import 'tailwindcss';
@import '@pongpakbn/tokens/preset/default.css';
@import '@pongpakbn/ui/styles.css';
${sso ? "@import '@pongpakbn/auth/styles.css';\n" : ''}`,

    'src/app/layout.tsx': `import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { WdsProvider } from '@pongpakbn/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';
import '@pongpakbn/fonts/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: '${displayName}',
  description: '${displayName} — powered by Workspace Design System',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const theme = readTheme((name) => jar.get(name)?.value, { defaultBrand: 'default' });

  return (
    <html
      lang="en"
      data-brand={theme.brand}
      data-theme={theme.ssrMode}
      data-density={theme.density}
      data-contrast={theme.ssrContrast}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider
          brand={theme.brand}
          mode={theme.mode}
          density={theme.density}
          contrast={theme.contrast}
        >
          <WdsProvider lang="en">{children}</WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
`,

    'src/app/auth/[...auth]/route.ts': `import { createAuthRouteHandler } from '@pongpakbn/auth/next';
import { getProjectAuthConfig } from '@/shared/auth';

const handler = createAuthRouteHandler(getProjectAuthConfig());

export const GET = handler.GET;
export const POST = handler.POST;
`,

    'src/app/api/health/route.ts': `import { createHealthHandler } from '@pongpakbn/app-core/health';

export const GET = createHealthHandler({
  service: '${id}',
  version: process.env.npm_package_version ?? '0.1.0',
  checks: {
    runtime: () => true,
  },
});
`,

    'src/app/api/v1/README.md': `# Versioned HTTP API (/api/v1/)

Place all external and client HTTP route handlers under \`src/app/api/v1/\`.

## Standards

- Wrap handlers with \`createApiRoute({ version: 'v1', auth, input, idempotency, handler })\` from \`@pongpakbn/app-core/api\`.
- Always return the standard \`{ ok, data | error, requestId }\` envelope.
- Use Expand-and-Contract for backwards-compatible additions; introduce \`/api/v2/\` only for breaking changes.
- Attach RFC 9745 \`Deprecation\` and RFC 8594 \`Sunset\` + \`Link\` headers via \`deprecation\` options before retiring an endpoint.
- Require \`Idempotency-Key\` on state-mutating POST endpoints that are retried by clients or webhooks.
`,

    'src/features/example/schema.ts': `import type { SafeParseSchema } from '@pongpakbn/app-core/errors';

export interface CreateExampleInput {
  title: string;
}

export interface ExampleRecord {
  id: string;
  title: string;
  createdAt: string;
}

export const createExampleSchema: SafeParseSchema<CreateExampleInput> = {
  safeParse(raw: unknown) {
    if (
      typeof raw === 'object' &&
      raw !== null &&
      'title' in raw &&
      typeof (raw as { title: unknown }).title === 'string' &&
      (raw as { title: string }).title.trim().length >= 2
    ) {
      return {
        success: true,
        data: { title: (raw as { title: string }).title.trim() },
      };
    }
    return {
      success: false,
      error: {
        message: 'Title must be at least 2 characters',
        issues: [{ path: ['title'], message: 'Must be at least 2 characters' }],
      },
    };
  },
};
`,

    'src/features/example/actions.ts': `'use server';

import { createSafeAction } from '@pongpakbn/app-core/action';
import { getCurrentSession } from '@/shared/auth';
import { createExampleSchema } from './schema';
import { createExampleItem } from './server/service';

export const createExampleAction = createSafeAction({
  name: 'example.create',
  auth: getCurrentSession,
  input: createExampleSchema,
  async handler({ input, session }) {
    return createExampleItem({
      title: input.title,
      actorId: session.user.id,
    });
  },
});
`,

    'src/features/example/server/service.ts': `import 'server-only';
import type { ExampleRecord } from '../schema';
import { insertExampleRow } from './repository';

export async function createExampleItem(params: {
  title: string;
  actorId: string;
}): Promise<ExampleRecord> {
  return insertExampleRow({
    title: params.title,
    ownerId: params.actorId,
  });
}
`,

    'src/features/example/server/repository.ts': `import 'server-only';
import type { ExampleRecord } from '../schema';

interface ExampleDbRow {
  id: string;
  title: string;
  owner_id: string;
  created_at: string;
}

function mapRowToRecord(row: ExampleDbRow): ExampleRecord {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
  };
}

export async function insertExampleRow(input: {
  title: string;
  ownerId: string;
}): Promise<ExampleRecord> {
  const row: ExampleDbRow = {
    id: crypto.randomUUID(),
    title: input.title,
    owner_id: input.ownerId,
    created_at: new Date().toISOString(),
  };
  return mapRowToRecord(row);
}
`,

    'src/shared/env.ts': `import { createEnv } from '@pongpakbn/app-core/env';

export function getEnv() {
  return createEnv({
    NODE_ENV: {
      enum: ['development', 'test', 'production'] as const,
      default: 'development',
    },
    WDS_AUTH_APP_URL: { required: true },
    WDS_AUTH_HUB_URL: { required: true },
    WDS_AUTH_ISSUER_URL: { required: true },
    WDS_AUTH_CLIENT_ID: { required: true },
    WDS_AUTH_CLIENT_SECRET: { required: true },
  });
}
`,

    'src/shared/auth.ts': `import { cookies } from 'next/headers';
import { defineProjectAuth, readProjectAuthEnv, type ProjectAuthConfig } from '@pongpakbn/auth/config';
import { getSession } from '@pongpakbn/auth/next';

let cachedConfig: ProjectAuthConfig | null = null;

export function getProjectAuthConfig(): ProjectAuthConfig {
  if (cachedConfig) return cachedConfig;
  const raw = readProjectAuthEnv(process.env, '${id}');
  if (!raw) {
    throw new Error('Missing Workspace SSO environment variables (WDS_AUTH_*)');
  }
  cachedConfig = defineProjectAuth(raw);
  return cachedConfig;
}

export async function getCurrentSession() {
  const jar = await cookies();
  const cookieHeader = jar
    .getAll()
    .map((c) => \`\${c.name}=\${c.value}\`)
    .join('; ');
  const config = getProjectAuthConfig();
  return getSession(
    new Request(config.appUrl, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
    }),
    config,
  );
}
`,

    'proxy.ts': `import { NextResponse, type NextRequest } from 'next/server';
import { applyAuthCookies, authProxy, misconfiguredResponse } from '@pongpakbn/auth/next';
import { getProjectAuthConfig } from '@/shared/auth';

export async function proxy(request: NextRequest) {
  let config;
  try {
    config = getProjectAuthConfig();
  } catch {
    return misconfiguredResponse();
  }

  const decision = await authProxy(request, config);
  if (decision.type === 'redirect' && decision.location) {
    const res = NextResponse.redirect(decision.location);
    return applyAuthCookies(res, decision.cookies);
  }
  if (decision.type === 'deny') {
    return applyAuthCookies(new NextResponse('Forbidden', { status: 403 }), decision.cookies);
  }
  if (decision.type === 'unavailable') {
    return applyAuthCookies(new NextResponse('Auth service unavailable', { status: 503 }), decision.cookies);
  }
  return applyAuthCookies(NextResponse.next(), decision.cookies);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
`,

    '.github/workflows/wds-check.yml': `name: Workspace Compliance Check

on:
  pull_request:
  push:
    branches: [main]

jobs:
  compliance:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: read
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - run: npm ci
        env:
          NODE_AUTH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
      - run: npx wds-manifest --check
      - run: npx ${checkCommand}
      - run: npm run lint
      - run: npm run lint:css
      - run: npm run typecheck
`,

    '.github/dependabot.yml': `version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      wds-packages:
        patterns:
          - '@pongpakbn/*'
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
`,

    'registry-entry.json': `${JSON.stringify(
      {
        id,
        status: 'proposed',
        manifestUrl: `${resolvedOrigin}/wds-workspace.json`,
        registeredAt: today,
        auth: {
          clientId: 'replace-with-supabase-oauth-client-id',
          redirectUris: [`${resolvedOrigin}/auth/callback`],
          returnOrigins: [resolvedOrigin],
        },
      },
      null,
      2,
    )}\n`,
  };

  if (!sso) {
    // --auth none: no Workspace SSO. Keep one seam (src/shared/auth.ts) so SSO can be switched on later in a single place.
    delete files['src/app/auth/[...auth]/route.ts'];
    delete files['proxy.ts'];
    delete files['registry-entry.json'];
    files['src/shared/env.ts'] = `import { createEnv } from '@pongpakbn/app-core/env';

export function getEnv() {
  return createEnv({
    NODE_ENV: {
      enum: ['development', 'test', 'production'] as const,
      default: 'development',
    },
    DEV_USER_ID: {
      default: '00000000-0000-0000-0000-000000000001',
    },
  });
}
`;
    files['src/shared/auth.ts'] = `import 'server-only';

// Scaffolded with "wds-init --auth none": there is NO sign-in. Every request acts as one fixed user.
// This is for local development only. To switch on Workspace SSO, replace this file with the SSO version
// (see docs/guides/new-project-playbook.md), add @pongpakbn/auth, proxy.ts and the WDS_AUTH_* variables,
// then run wds-check without --allow-no-auth.

export interface DevSession {
  user: { id: string };
}

export function getCurrentUserId(): string {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Auth is disabled (wds-init --auth none). Enable Workspace SSO before running in production.');
  }
  return process.env.DEV_USER_ID ?? '00000000-0000-0000-0000-000000000001';
}

export async function getCurrentSession(): Promise<DevSession> {
  return { user: { id: getCurrentUserId() } };
}
`;
  }

  const results = [];
  for (const [relPath, content] of Object.entries(files)) {
    const res = writeFileSafe(path.join(rootDir, relPath), content, { force });
    results.push({ file: relPath, status: res.status });
  }

  return {
    id,
    auth,
    name: displayName,
    origin: resolvedOrigin,
    dir: rootDir,
    results,
  };
}
