# 14 — Central Workspace App Architecture Standards

Status: **Adopted** (2026-12-10). Applies to every new project joining the Workspace and serves as the migration target for existing projects (`vaultessed`, `riphsa`, `clovork`).

Every project in the Workspace shares two mandatory platform foundations:
1. **Login through Workspace** (`@pongpakbn/auth` + hub SSO at `https://wds-workspace.vercel.app`, see [13 Workspace sign-in](13-auth-sso.md)). During early local development a project may be scaffolded with `wds-init --auth none` (no sign-in, one fixed dev user behind `src/shared/auth.ts`). Such a project is not deployable: `wds-check` fails without `--allow-no-auth`, and the auth stub throws in production. Enable SSO before the first deploy.
2. **Design through Workspace** (`@pongpakbn/tokens` house brand `default`, `@pongpakbn/ui`, `@pongpakbn/icons`, `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`, see [08 Governance](08-governance.md)).

This document defines the engineering standard for everything else inside a Workspace application: system boundaries, auth/RBAC, domain invariants, security, migrations, F/E and B/E layering, API versioning, naming conventions, and developer experience.

---

## 14.1 System design: Control Plane vs Data Plane

The Workspace separates shared platform concerns (Control Plane) from domain applications (Data Plane):

```text
  CONTROL PLANE (central hub: Pongpakbn/work-space)
  +-------------------------------------------------------------------+
  | Identity Provider: Supabase Auth OAuth 2.1 / OIDC                 |
  | Workspace Hub:     apps/workspace (wds-workspace.vercel.app)      |
  |                    - /login, /register, /oauth/consent, /account  |
  |                    - /projects, /tokens, /illustrations, /storybook|
  | Registry & Policy: registry/{projects,snapshot,auth-policy,       |
  |                    design-policy}.json + tools/registry/sync.mjs  |
  | Shared Packages:   @pongpakbn/{tokens,ui,themes,icons,fonts,      |
  |                    illustrations,cat-avatars,auth,workspace-kit,  |
  |                    eslint-plugin,stylelint-config}                |
  +-------------------------------------------------------------------+
                   | OAuth 2.1 tokens + versioned packages
                   v
  DATA PLANE (independent child apps: vaultessed, riphsa, clovork, ...)
  +-------------------------------------------------------------------+
  | Own repository, own deployment, own domain database / state       |
  | Public /wds-workspace.json manifest + /api/health endpoint        |
  | Enforces reusable-project-ci.yml on every PR                      |
  +-------------------------------------------------------------------+
```

**Invariants:**
- Child apps never share a database with another child app unless explicitly isolated with restrictive RLS policies (`client_id` scoping, see [13.9](13-auth-sso.md#139-who-may-enter-which-project)).
- A child app outage never breaks the hub build (`registry/snapshot/` keeps last-good data).
- A hub outage never silently signs out active users with valid access tokens (proxies return `503` without clearing session cookies).

---

## 14.2 Two-layer Auth & RBAC

| Layer | Owner | Responsibility | Mechanism |
|---|---|---|---|
| **Layer 1: Identity & Project Entry** | Control Plane (`@pongpakbn/auth` + hub) | Who is the user (`sub`, email, username)? May they enter this project at all? | OAuth 2.1 + PKCE, `httpOnly` `__Host-wds-at`/`__Host-wds-rt` cookies, JWKS verification (`iss`, `aud`, `exp`, `client_id`), `access: open \| members` |
| **Layer 2: Domain Authorization (RBAC / RLS)** | Data Plane (each child app) | What may this user read, create, update, or delete inside this app? | App-owned roles/permissions checked in `server/services/*.ts` and enforced in DB via RLS (`auth.uid()` + restrictive `client_id` policy) |

**Rules:**
- Never trust client-supplied user IDs, roles, or org IDs. Always derive `actorId` from the verified server session (`getSession()` / `requireSession()`).
- Always keep `/wds-workspace.json`, `/api/health`, and `/auth/*` public in `authProxy` so registry sync and OAuth callbacks are never redirected.
- Sensitive mutations (account deletion, billing/spend, destructive bulk actions) must call `requireSession({ live: true })` to verify the grant has not been revoked within the access-token window.

---

## 14.3 Core domain invariants

### Money & currency
- Store and compute monetary amounts in **minor units** as integers (`number` within `Number.MAX_SAFE_INTEGER` or `bigint` / PostgreSQL `BIGINT` / `NUMERIC`), never IEEE-754 floating-point dollars/baht.
- Always store an explicit ISO 4217 currency code (`THB`, `USD`) alongside the amount (`amountMinor`, `currency`).
- Format exclusively at the UI boundary using `Intl.NumberFormat` / `@pongpakbn/ui` `SignedAmount` with `WdsProvider currency`.

### Dates, timezones & Thai calendar
- Store all timestamps in **UTC** (`TIMESTAMPTZ` in PostgreSQL, ISO-8601 `...Z` strings in JSON APIs).
- Store calendar dates (birthdays, invoice dates, due dates) as plain ISO date strings (`YYYY-MM-DD`, PostgreSQL `DATE`), never midnight timestamps.
- Display timestamps in `Asia/Bangkok` (`UTC+7`) by default. In Thai locale (`th`), display Buddhist Era (`พ.ศ.`) via `Intl.DateTimeFormat` / `@pongpakbn/ui` `DatePicker` while keeping wire and DB storage strictly Gregorian ISO-8601.

### Pagination
- Every list endpoint MUST be paginated with a server-enforced max page size (`limit <= 100`, default `20` or `50`).
- Prefer **cursor-based pagination** (`cursor`, `limit`, deterministic `ORDER BY created_at DESC, id DESC`) for feeds and growing tables; reserve offset pagination for small, bounded admin tables.
- Response shape: `{ items: T[], page: { nextCursor: string | null, hasMore: boolean } }`.

### Audit logs
- Every state-changing domain action writes an append-only audit event containing: `id`, `occurredAt` (UTC), `actorId`, `action` (`resource.verb`, e.g. `invoice.deleted`), `resourceType`, `resourceId`, `requestId`, and minimal non-secret metadata.
- Never log passwords, tokens, session cookies, `Authorization` headers, `clientSecret`, or raw PII beyond opaque IDs.

---

## 14.4 Security headers, idempotency & rate limiting

### HTTP security headers (every app)
Set via `next.config.ts` and per-request CSP in `src/proxy.ts`:
- `Content-Security-Policy`: nonce-based `script-src`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'` (except explicitly framed routes).
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (production HTTPS).
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### Idempotency
- Every non-idempotent write endpoint (`POST /api/v1/...` creating financial, billing, external API, or irreversible records) MUST accept an `Idempotency-Key` header (UUIDv4, stored with `(actor_id, idempotency_key)` unique constraint for >= 24 hours).
- Replaying the same key with the same payload returns the original response; replaying with a different payload returns `409 Conflict`.

### Rate limiting
- Protect auth, AI/LLM spend, upload, and public write endpoints with sliding-window rate limits keyed by `actorId` (authenticated) or hashed IP (unauthenticated).
- Return `429 Too Many Requests` with `Retry-After` (seconds) and standard Problem Details JSON.

---

## 14.5 Background jobs & scheduled work

- Never block an HTTP request handler for slow external I/O, batch imports, PDF generation, or multi-step AI workflows (> 5 s).
- Enqueue work to a durable job runner / queue or scheduled workflow with:
  - **Idempotent handlers** (safe to run at least once).
  - **Bounded retries** with exponential backoff + jitter.
  - **Dead-letter visibility** (failed jobs recorded with `requestId` and error summary for operator replay).
  - **Explicit timeouts** on every outbound `fetch` (`AbortSignal.timeout(...)`).

---

## 14.6 Zero-downtime database migrations

Follow **Expand-and-Contract** for every schema change:
1. **Expand:** Add nullable columns, new tables, or `CREATE INDEX CONCURRENTLY` (outside transactions) so the currently running app version continues working untouched.
2. **Backfill:** Populate new columns/tables in bounded batches with idempotent scripts.
3. **Dual-write / Switch:** Deploy code that writes both old and new fields (if renaming) and reads the new field with fallback.
4. **Contract:** Once zero live traffic uses the old schema (next release), drop legacy columns/constraints.

Rules:
- Set `lock_timeout` and `statement_timeout` on migration sessions so DDL never stalls production traffic.
- Never rewrite or edit an already-applied migration file; always add a new forward migration.

---

## 14.7 Deprecation & codemods

Consistent with [08 Governance §8.5–8.6](08-governance.md):
- Mark deprecated tokens with DTCG `$deprecated`, TypeScript APIs with `@deprecated` JSDoc, and HTTP endpoints with RFC 8594 / RFC 9745 headers (see §14.11).
- Keep deprecated interfaces working for at least **1 minor release and 60 days**.
- Ship a codemod or copy-pasteable migration guide before any breaking removal.

---

## 14.8 Bundle & performance budgets

| Metric / Asset | Target Budget | Verification |
|---|---|---|
| Core Web Vitals (p75 mobile) | LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 | Vercel Analytics / Lighthouse CI |
| Route initial client JS (gzip) | <= 150 KB per route (excluding lazy charts/editors) | `next build` route table / bundle analyzer |
| Token CSS (base + default + locale-th) | <= 6 KB gzip | `packages/tokens` build output |
| Dead code & unused exports | 0 unignored findings | `knip` (`knip.json`) |
| Tree-shaking | Package factories annotated `/* @__PURE__ */`, `"sideEffects": false` (or `["*.css"]`) | Package build & `check-dist` |

---

## 14.9 Two-minute local dev standard

Any contributor (or fresh machine) must reach a running app in under 2 minutes:
1. Pin tool versions in `.mise.toml` (`node = "24"`, `npm = "11"`).
2. Commit `.env.example` with **names and safe comments only** (never secrets).
3. Run `npm ci && npm run dev` with zero hidden manual steps (asset copies and data generation run automatically in `predev` / `prebuild`).
4. Provide a clean local auth path (`allowLocalhost: true` outside production, or documented local Supabase stack) and deterministic seed data.
5. Install local git hooks with `lefthook.yml` (`no-emoji`, lint, fast tests).

---

## 14.10 Frontend & Backend 3-layer blueprint

Every Next.js App Router project follows a strict 3-layer architecture with unidirectional dependencies:

```text
  FRONTEND (src/components -> src/features -> src/lib/api)
  +---------------------------------------------------------------+
  | 1. Presentation (src/components/, app/**/page.tsx)            |
  |    - @pongpakbn/ui + tokens only, zero raw fetch/SQL          |
  | 2. Application / State (src/features/<domain>/)               |
  |    - hooks, query keys, form validation, view models          |
  | 3. Data / Transport (src/lib/api/)                            |
  |    - typed fetch wrappers, Zod/schema parsing, error mapping  |
  +---------------------------------------------------------------+

  BACKEND (app/api/v1 -> src/server/services -> src/server/repositories)
  +---------------------------------------------------------------+
  | 1. Transport (src/app/api/v1/<resource>/route.ts)             |
  |    - parse params/body (Zod), check session, call service,    |
  |      map domain errors to HTTP Problem Details. ZERO SQL.     |
  | 2. Service / Domain (src/server/services/<domain>.service.ts) |
  |    - business rules, Layer 2 RBAC, transactions, idempotency, |
  |      audit logging. Operates ONLY on camelCase domain types.  |
  | 3. Repository (src/server/repositories/<domain>.repository.ts)|
  |    - SQL / ORM / Supabase queries ONLY.                       |
  |    - THE SINGLE BOUNDARY mapping DB snake_case <-> camelCase. |
  +---------------------------------------------------------------+
```

**Dependency rules:**
- `app/api/**` may import `server/services/**`, never `server/repositories/**` directly.
- `server/services/**` may import `server/repositories/**`, never `next/server` request/response objects.
- `server/repositories/**` may never import from `components/`, `features/`, or `app/`.
- Server-only modules import `server-only` (or live under `src/server/`) so client bundles fail at build time if accidentally imported.

---

## 14.11 Backend API versioning & evolution

See [ADR-0002](../adr/0002-api-versioning-and-naming.md) for the full decision record.

- **Prefix every application API with `/api/v1/<resource>`** (exceptions: `/api/health`, `/auth/*`, `/wds-workspace.json`).
- **Evolve within `v1` via Expand-and-Contract:** additive optional fields and new endpoints stay in `v1`. Never rename, remove, or narrow the type of an existing field in place.
- **Cut `/api/v2/` only for breaking contract changes**, running `v1` and `v2` concurrently during the deprecation window.
- **Standard deprecation headers (RFC 9745 + RFC 8594):** every deprecated endpoint must emit:
  - `Deprecation: @<unix-timestamp>` (RFC 9745)
  - `Sunset: <HTTP-date>` (RFC 8594)
  - `Link: <https://.../docs/migration>; rel="deprecation"`
- **Error contract (RFC 9457 Problem Details):**
  ```json
  {
    "type": "https://wds-workspace.vercel.app/errors/validation-failed",
    "title": "Validation failed",
    "status": 422,
    "detail": "amountMinor must be a non-negative integer",
    "code": "VALIDATION_FAILED",
    "requestId": "req_01J..."
  }
  ```

---

## 14.12 Complete naming convention matrix

| Layer / Artifact | Convention | Examples | Notes |
|---|---|---|---|
| Files & directories | `kebab-case` | `project-detail.tsx`, `invoice.service.ts`, `auth-policy.json` | Exception: Next.js conventions (`[id]`, `route.ts`, `page.tsx`, `layout.tsx`, `proxy.ts`) |
| URL routes & API paths | `kebab-case` (plural nouns for REST resources) | `/api/v1/budget-entries`, `/projects/vaultessed` | No verbs in REST paths unless sub-action (`/invoices/:id/cancel`) |
| Package names & project IDs | `kebab-case` | `@pongpakbn/workspace-kit`, `vaultessed` | Project IDs immutable once registered |
| Design tokens & CSS custom properties | `kebab-case` dotted / `--wds-*` | `color.text.primary`, `--wds-color-text-primary` | Governed by `tools/token-lint/vocabulary.json` |
| TypeScript variables, functions, methods, props | `camelCase` | `readTheme`, `amountMinor`, `isLoading` | Booleans start with `is`, `has`, `can`, `should` |
| JSON API request & response fields | `camelCase` | `{ "createdAt": "...", "amountMinor": 1500 }` | Consistent across all Workspace APIs |
| React components, TS types, interfaces, classes | `PascalCase` | `ProjectDetail`, `WorkspaceSession`, `AuthConfigError` | No `I` prefix on interfaces (`User`, not `IUser`) |
| PostgreSQL tables, columns, indexes, SQL functions | `snake_case` (plural table names) | `budget_entries`, `created_at`, `idx_budget_entries_user_id` | Never quoted mixed-case identifiers in Postgres |
| Environment variables & compile-time constants | `UPPER_SNAKE_CASE` | `WDS_AUTH_CLIENT_ID`, `MAX_BYTES` | Prefix public browser vars with `NEXT_PUBLIC_`; never prefix secrets |

### The single `repository.ts` mapping boundary
- **Database rows (`snake_case`) never escape `src/server/repositories/*.ts`.**
- Every repository file defines explicit row-to-domain mappers (`toDomain(row)` / `toInsertRow(input)`).
- Services, API routes, and React components work exclusively with `camelCase` TypeScript domain types. No ad-hoc key conversion middleware and no mixed `snake_case`/`camelCase` objects in application code.

---

## 14.13 Standard tooling stack

| Category | Standard Tool | Config / Entry |
|---|---|---|
| Runtime & package manager | Node 24 LTS, npm 11 workspaces | `.mise.toml`, `package.json#engines` |
| Framework & language | Next.js 16 (App Router), React 19, TypeScript 5.9 (`strict: true`) | `tsconfig.json` |
| Styling & UI | Tailwind CSS v4 + `@pongpakbn/tokens/preset/default.css` + `@pongpakbn/ui` | `globals.css` |
| Auth | `@pongpakbn/auth` (`createAuthRouteHandler`, `authProxy`, `AccountMenu`) | `src/lib/auth.ts`, `src/proxy.ts` |
| Registry & scaffolding | `@pongpakbn/workspace-kit` (`wds-init`, `wds-manifest`, `wds-check`) | `wds-workspace.config.json` |
| Linting & dead code | ESLint 9 + `@pongpakbn/eslint-plugin`, Stylelint + `@pongpakbn/stylelint-config`, Knip | `eslint.config.*`, `stylelint.config.*`, `knip.json` |
| Testing | Vitest + Testing Library + axe (unit/a11y), Playwright (E2E/visual) | `vitest.config.ts` |
| Build, hooks & CI | Turborepo, Changesets, Lefthook, GitHub Actions (`reusable-project-ci.yml`), Gitleaks | `turbo.json`, `lefthook.yml`, `.github/workflows/` |
