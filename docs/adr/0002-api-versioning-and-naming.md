# ADR-0002: Backend API Versioning and Cross-Layer Naming Boundary

- **Status:** Accepted
- **Date:** 2026-12-10
- **Context:** Standardizing HTTP APIs, database schemas, and TypeScript domain code across all Workspace applications (`docs/architecture/14-app-architecture-standards.md`)

## Context

Workspace apps are built with Next.js App Router (TypeScript) backed by PostgreSQL (Supabase / Neon). Without an explicit contract:
- Database column names (`snake_case`) frequently leak into service functions, JSON responses, and React props, creating inconsistent mixed-case codebases.
- Unversioned `/api/*` routes make breaking response changes risky once multiple clients (browser tabs, background jobs, mobile/PWA caches, or hub integrations) depend on them.

## Decision

1. **Explicit URL path versioning (`/api/v1/<resource>`):**
   - All domain HTTP endpoints live under `/api/v1/...`.
   - Operational/protocol endpoints (`/api/health`, `/auth/*`, `/wds-workspace.json`) remain unversioned at their well-known paths.
2. **Expand-and-Contract inside a major version:**
   - Additive fields and new endpoints ship inside `v1` without bumping the path version.
   - Breaking changes require a new `/api/v2/<resource>` route running alongside `v1` for at least 60 days.
   - Deprecated endpoints emit standard **RFC 9745 (`Deprecation`, `Link` with `rel="deprecation"`)** and **RFC 8594 (`Sunset`)** headers.
   - Error responses follow **RFC 9457 Problem Details** with a machine-readable `code` and `requestId`.
3. **Single `repository.ts` naming mapping boundary:**
   - PostgreSQL uses strictly `snake_case` (plural table names, `snake_case` columns/indexes).
   - TypeScript domain types, services, JSON API payloads, and React props use strictly `camelCase`.
   - Files, directories, URL segments, tokens, and IDs use strictly `kebab-case`.
   - `src/server/repositories/*.repository.ts` is the **only** layer permitted to see `snake_case` DB rows and must map explicitly to/from `camelCase` domain objects.

## Consequences

- **Positive:** Zero mixed-case leakage into UI or services; type-safe explicit mappers catch schema drift at compile time; predictable client upgrades with standard HTTP deprecation signals.
- **Negative:** Slight boilerplate in repository mapper functions compared to returning raw ORM rows directly.
- **Mitigation:** Keep mappers small, pure, co-located in `<domain>.repository.ts`, and unit-tested alongside repository contracts.
