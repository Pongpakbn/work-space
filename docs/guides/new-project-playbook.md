# New Project Playbook (Step-by-Step Order)

The exact order to follow whenever starting a new product/project under the Central Workspace Hub.
For deep technical rules, see:
- [Joining the Workspace](joining-the-workspace.md) (package setup, CSS, manifest details)
- [14 App Architecture Standards](../architecture/14-app-architecture-standards.md) (F/E & B/E layers, API versioning, naming conventions, DB/RLS, security)
- [13 Auth & SSO](../architecture/13-auth-sso.md) (OIDC / Supabase Auth details)

---

## Step 1: Provision & Register on the Hub (`work-space`)

Run the onboarding CLI from the `work-space` repo first so the new project gets its OAuth client, GitHub Packages read access, and registry entry:

```bash
# 1. Preview first with --dry-run
node tools/registry/onboard.mjs \
  --id <project-slug> \
  --url https://<project-slug>.vercel.app \
  --repo https://github.com/Pongpakbn/<repo-name> \
  --dry-run

# 2. Run for real (requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and gh CLI auth)
node tools/registry/onboard.mjs \
  --id <project-slug> \
  --url https://<project-slug>.vercel.app \
  --repo https://github.com/Pongpakbn/<repo-name>
```

Save the printed `WDS_AUTH_CLIENT_ID`, `WDS_AUTH_CLIENT_SECRET`, and `WDS_AUTH_SESSION_SECRET` for Step 3.

---

## Step 2: Scaffold the New Project Repo

In the new project's repository, make sure `~/.npmrc` has your GitHub Packages `read:packages` token, then run `wds-init`:

```bash
npx --package=@pongpakbn/workspace-kit wds-init \
  --id <project-slug> \
  --name "<Project Name>" \
  --origin https://<project-slug>.vercel.app
```

This generates the standard Workspace project structure:
- **Config & Tooling:** `.npmrc`, `.mise.toml`, `tsconfig.json` (`@pongpakbn/tsconfig`), `eslint.config.mjs` (`@pongpakbn/eslint-config`), `stylelint.config.mjs` (`@pongpakbn/stylelint-config`), `lefthook.yml`, `wds-workspace.config.json`
- **AI & Engineering Rules:** `AGENTS.md` and `CLAUDE.md` (keep synced anytime via `npx wds-sync-rules`)
- **Design System (`default`):** `src/app/globals.css` (`@pongpakbn/tokens/preset/default.css` + `@pongpakbn/ui` + `@pongpakbn/auth` + `@pongpakbn/fonts`) and `src/app/layout.tsx` (`ThemeScript`, `ThemeProvider`, `WdsProvider`, `WorkspaceAuthProvider`)
- **Central Auth (SSO):** `src/shared/auth.ts` (`defineProjectAuth`), `proxy.ts` (`authProxy` with `/auth`, `/wds-workspace.json`, `/api/health` open by default), `src/app/auth/[...auth]/route.ts` (`createAuthRouteHandler`)
- **Standard F/E + B/E Layers:** `src/app/api/health/route.ts`, `src/app/api/v1/`, `src/features/<domain>/{schema.ts,actions.ts,components/,server/{service.ts,repository.ts}}`, `src/shared/env.ts`
- **CI:** `.github/workflows/wds-check.yml` calling `Pongpakbn/work-space/.github/workflows/reusable-project-ci.yml@main`

### Starting without sign-in (`--auth none`)

For early local development you can scaffold without Workspace SSO and connect it later:

```bash
npx --package=@pongpakbn/workspace-kit wds-init --id <project-slug> --name "<Project Name>" --auth none
```

- Left out: `@pongpakbn/auth`, `proxy.ts`, `src/app/auth/[...auth]/route.ts`, `registry-entry.json` and the `WDS_AUTH_*` variables.
- `src/shared/auth.ts` becomes a stub: `getCurrentUserId()` and `getCurrentSession()` return one fixed user from `DEV_USER_ID`. Keep every "who is the user" call going through this file so SSO can replace it in one place.
- The generated `wds:check` script, `lefthook.yml` and CI run `wds-check --allow-no-auth`, which only warns about the missing auth package.
- **Not deployable:** the stub throws when `NODE_ENV=production`, and plain `wds-check` (without the flag) fails. Do not expose the app on the internet; anyone could use it.
- Turning SSO on later: install `@pongpakbn/auth`, restore `proxy.ts`, the auth route and the `WDS_AUTH_*` variables (copy them from a project scaffolded with the default `--auth sso`), register the project (Step 1), replace `src/shared/auth.ts`, and drop `--allow-no-auth` from the three places above.

Install dependencies (`npm install`) and verify the scaffold immediately:

```bash
npx wds-manifest
npx wds-check
```

---

## Step 3: Configure Env Vars & Deploy First Preview/Prod

1. **Local dev:** Copy `.env.example` to `.env.local` and fill in `WDS_AUTH_*` and project DB keys.
2. **Vercel:** Set `NPM_RC` (Production + Preview) and all `WDS_AUTH_*` variables printed in Step 1.
3. **Deploy:** Deploy the project so `https://<project-slug>.vercel.app/wds-workspace.json` and `/api/health` return `200 OK` (no `307` login redirect).

---

## Step 4: Activate Registration in `work-space`

1. In `work-space`, set `"status": "active"` in `registry/projects/<project-slug>.json` (keep `auth` and `links` accurate).
2. Verify before opening the PR:
   ```bash
   npm run registry:check -- --only-changed
   ```
3. Open and merge the PR in `work-space`. Once `apps/workspace` redeploys, `auth.generated.json` includes the new project and Workspace SSO login + `/api/profile/` work end-to-end.

---

## Step 5: Ongoing Development Rules (Every Feature & PR)

When building features in the new project:
1. **Before building UI:** Check `packages/ui/README.md` (`@pongpakbn/ui`) and `@pongpakbn/icons` for existing components and icons (never use emoji).
2. **F/E & B/E separation:**
   - Keep `src/app/` thin; put domain logic in `src/features/<domain>/server/service.ts` and DB queries in `repository.ts`.
   - Convert PostgreSQL `snake_case` <-> TypeScript/JSON `camelCase` only inside `repository.ts`.
   - Use `createSafeAction` for internal mutations and `createApiRoute` under `/api/v1/...` for external/cross-app HTTP APIs.
   - Wrap Next.js config with `withWdsConfig` (`@pongpakbn/app-core`) for standard security headers.
3. **Before every PR:**
   ```bash
   npx wds-manifest
   npx wds-check
   npm run lint
   npm run typecheck
   npm test
   ```
4. **When starting an AI Coding Agent on the new repo:** Tell it to read `AGENTS.md` and `CLAUDE.md` first — all naming, layering, auth, and design rules are already encoded there.
