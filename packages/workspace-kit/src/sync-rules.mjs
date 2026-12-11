import fs from 'node:fs';
import path from 'node:path';

export const RULES_VERSION = 1;

export function renderAgentsMd() {
  return `<!-- wds-rules-version: ${RULES_VERSION} -->
# Workspace Engineering Rules (AGENTS.md)

This project follows the Central Workspace Engineering Standard. Keep this file in sync via \`wds-sync-rules\`.

## 1. Icons, Not Emoji

- NEVER use Unicode emoji characters anywhere: UI copy, JSX, TypeScript/JavaScript strings, comments, docs, PR titles, or commit messages.
- Use icons from \`@pongpakbn/icons\` or plain ASCII/text labels instead.

## 2. Design System

- Load the Workspace design preset in \`src/app/globals.css\`:
  - \`@import 'tailwindcss';\`
  - \`@import '@pongpakbn/tokens/preset/default.css';\`
  - \`@import '@pongpakbn/ui/styles.css';\`
  - \`@import '@pongpakbn/auth/styles.css';\`
- Use semantic role tokens (\`bg-surface-card\`, \`text-text-primary\`, \`border-border-subtle\`) and \`@pongpakbn/ui\` components.
- Do not use raw Tailwind palette colors (\`bg-blue-600\`, \`bg-white\`), arbitrary values (\`p-[13px]\`), raw numeric scale utilities (\`z-50\`, \`opacity-50\`), or visual class overrides on \`@pongpakbn/ui\` components.
- Never remove focus indicators (\`outline-none\`) without \`wds-focus-ring\`.

## 3. Authentication (Workspace SSO)

- Every project authenticates through Workspace SSO via \`@pongpakbn/auth\`.
- Mount \`src/app/auth/[...auth]/route.ts\` using \`createAuthRouteHandler\` and protect routes in \`proxy.ts\` with \`authProxy\`.
- NEVER call \`supabase.auth.signInWithPassword\`, \`signUp\`, \`resetPasswordForEmail\`, or \`signInWithOtp\` directly in child projects.

## 4. Frontend and Backend Layering

- \`src/app/\`: Next.js routing, layouts, Server Component shells, and Route Handlers.
- \`src/features/<feature>/\`:
  - \`schema.ts\`: input/output validation schemas.
  - \`actions.ts\`: \`'use server'\` Server Actions wrapped in \`createSafeAction\` from \`@pongpakbn/app-core\`.
  - \`server/service.ts\`: server-only business logic (\`import 'server-only'\`).
  - \`server/repository.ts\`: server-only data access and single \`snake_case\` <-> \`camelCase\` mapping boundary.
- \`src/shared/\`: shared environment validation (\`env.ts\`), auth setup (\`auth.ts\`), and cross-feature helpers.
- Client/UI files (\`'use client'\`, \`components/**\`, \`hooks/**\`) must NEVER import \`server-only\`, \`**/server/**\`, or \`**/shared/db*\`.

## 5. API Versioning and Runtime Contracts

- Version HTTP endpoints under \`/api/v1/...\` using \`createApiRoute\` from \`@pongpakbn/app-core\`.
- Evolve APIs using Expand-and-Contract; emit RFC 9745 \`Deprecation\` and RFC 8594 \`Sunset\` + \`Link\` headers when retiring versions.
- Expose \`GET /api/health\` via \`createHealthHandler\` (kept public in \`proxy.ts\`).
- Return standard \`{ ok, data | error, requestId }\` envelopes with \`snake_case\` \`AppErrorCode\` values.

## 6. Naming Conventions

- Files and directories: \`kebab-case\` (Next.js dynamic segments like \`[id]\`, \`[...auth]\`, and \`(group)\` are allowed).
- Variables, functions, hooks, TypeScript fields: \`camelCase\`.
- React components, classes, TypeScript types and interfaces: \`PascalCase\`.
- Constants and environment variables: \`UPPER_SNAKE_CASE\`.
- Database columns, SQL tables, and \`AppErrorCode\` values: \`snake_case\` (mapped exclusively in \`server/repository.ts\`).
- URLs, project IDs, package names, and icon names: \`kebab-case\`.

## 7. Packages, Manifest, and CI Compliance

- Install \`@pongpakbn/*\` packages from GitHub Packages via \`.npmrc\`; never commit \`vendor/*.tgz\`.
- Keep the \`@pongpakbn/*\` fixed design group in lockstep.
- Regenerate \`public/wds-workspace.json\` with \`wds-manifest\` and validate compliance with \`wds-check\`.
`;
}

export function renderClaudeMd() {
  return `<!-- wds-rules-version: ${RULES_VERSION} -->
# Repo Rules (CLAUDE.md)

Read and follow [AGENTS.md](./AGENTS.md) for full Workspace engineering standards.

## Mandatory Rules

- **Icons, not emoji**: Never use Unicode emoji anywhere (UI, code, comments, docs, commit messages, copy). Use \`@pongpakbn/icons\` or plain text.
- **Workspace SSO only**: Authenticate through \`@pongpakbn/auth\`; never add direct Supabase password/OTP sign-in calls.
- **Design tokens only**: Use \`@pongpakbn/tokens/preset/default.css\` and \`@pongpakbn/ui\` without arbitrary values, raw palette colors, or visual overrides.
- **Strict layering**: Client/UI code never imports \`server-only\`, \`**/server/**\`, or \`**/shared/db*\`.
- **Naming**: \`kebab-case\` files/URLs, \`camelCase\` variables/functions, \`PascalCase\` components/types, \`UPPER_SNAKE_CASE\` env/constants, \`snake_case\` DB columns and \`AppErrorCode\` (mapped in \`server/repository.ts\`).
- **API versioning**: Serve HTTP routes under \`/api/v1/...\` with \`createApiRoute\` and keep \`GET /api/health\` public.
`;
}

export function syncRules({ dir = process.cwd(), check = false } = {}) {
  const targetDir = path.resolve(dir);
  const files = [
    { name: 'AGENTS.md', expected: renderAgentsMd() },
    { name: 'CLAUDE.md', expected: renderClaudeMd() },
  ];

  const drift = [];
  const written = [];

  for (const { name, expected } of files) {
    const filePath = path.join(targetDir, name);
    const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
    if (check) {
      if (current !== expected) {
        drift.push({ file: name, reason: current === null ? 'missing' : 'out_of_date' });
      }
    } else {
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(filePath, expected, 'utf8');
      written.push(name);
    }
  }

  return {
    ok: drift.length === 0,
    version: RULES_VERSION,
    written,
    drift,
  };
}
