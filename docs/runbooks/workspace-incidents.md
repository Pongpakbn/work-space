# Workspace Platform Incident Runbooks

Operational procedures for the central Workspace hub (`apps/workspace`), SSO (`@pongpakbn/auth` + Supabase Auth OAuth 2.1), Registry (`tools/registry/`), and Package Distribution (`@pongpakbn/*`).

---

## 1. Registry sync fails with HTTP 307 / 302 redirect on `/wds-workspace.json`

**Symptom:** `npm run registry:check` or `registry-sync.yml` reports:
`error <id>: manifest rejected: redirected (307); the manifest must be served at the registered URL`

**Root cause:** The child project's auth middleware (`src/proxy.ts` / `authProxy`) is intercepting `/wds-workspace.json` and redirecting unauthenticated requests to `/auth/login`, or the host redirects apex to `www.` (or vice versa).

**Resolution:**
1. Verify with `curl -i https://<project>/wds-workspace.json` (inspect `Location` header).
2. If redirected to `/auth/login`: add `'/wds-workspace.json'` to `publicPaths` in `defineProjectAuth(...)` (and upgrade to `@pongpakbn/auth` where `/wds-workspace.json` is exempted by default).
3. If redirected between hosts (e.g. apex vs `www`): update `manifestUrl` in `registry/projects/<id>.json` to the canonical non-redirecting URL.
4. Re-verify with `npm run registry:check -- --only-changed` (or `npm run registry:sync`).

---

## 2. SSO sign-in fails with `redirect_uri_mismatch` or `invalid_client`

**Symptom:** Users clicking sign-in on a child project land on a Supabase error or `/auth/error`.

**Checklist:**
1. Confirm exact string equality across all three places:
   - Child project env var `WDS_AUTH_APP_URL` + `/auth/callback`
   - `registry/projects/<id>.json` -> `auth.redirectUris` and `auth.returnOrigins`
   - Supabase Dashboard -> Authentication -> OAuth Apps -> client's Redirect URIs
2. Verify `WDS_AUTH_CLIENT_ID` matches `registry/projects/<id>.json` -> `auth.clientId`.
3. Verify `WDS_AUTH_CLIENT_SECRET` is set in Vercel (server-only, never `NEXT_PUBLIC_`, no trailing newline).
4. Confirm the hub (`apps/workspace`) has rebuilt `data/auth.generated.json` after the registration PR merged to `main`.

---

## 3. Child app returns `503 Service Unavailable` from `authProxy`

**Symptom:** All protected routes on a child app return `503`.

**Root cause:** Intentional fail-closed behavior when either:
- Required `WDS_AUTH_*` env vars are missing/malformed in production, OR
- Supabase JWKS / token endpoint is temporarily unreachable.

**Resolution:**
1. Check server logs for `AuthConfigError` (lists missing/invalid env var names without printing secrets).
2. Check Supabase status and `curl -fsS ${WDS_AUTH_ISSUER_URL}/auth/v1/.well-known/jwks.json`.
3. Note: active user cookies are **not** cleared during a 503 outage; once config or IdP recovers, sessions resume automatically.

---

## 4. Secret leaked into `wds-workspace.json` or a repository

**Symptom:** `registry:check` rejects a manifest (`looks like a JWT / API key / connection string`), or `gitleaks` fails in `reusable-project-ci.yml`.

**Immediate actions (in order):**
1. **Rotate/revoke the credential immediately** in the upstream provider (Supabase, GitHub, Vercel, OpenAI/Gemini). Do not wait for git history cleanup first.
2. Remove the secret from `wds-workspace.config.json` / `.env.example` / source code and redeploy the child project so the public `/wds-workspace.json` no longer serves it.
3. Run `npm run registry:sync` in `work-space` to verify the new manifest passes and no snapshot retains sensitive strings.
4. Audit `git log` and purge from history if committed to a public repo.

---

## 5. CI or Vercel fails installing `@pongpakbn/*` (`401` or `403 permission_denied: read_package`)

**Symptom:** Local machine installs fine, but GitHub Actions fails with `403` or Vercel fails with `401`.

**Resolution:**
- **GitHub Actions `403`:** The child repo is missing **Manage Actions access (Read)** on one or more `@pongpakbn/*` packages (note: *Manage Codespaces access* does not apply to Actions). Run:
  ```bash
  node tools/registry/grant-access.mjs --repo Pongpakbn/<repo> --dry-run
  ```
  and grant Read access on every listed package (or set a repo secret `GH_PACKAGES_TOKEN` with `read:packages`).
- **Vercel `401`:** Vercel ignores `NODE_AUTH_TOKEN`. Set the `NPM_RC` environment variable (Production and Preview) to:
  ```ini
  registry=https://registry.npmjs.org
  @pongpakbn:registry=https://npm.pkg.github.com/
  //npm.pkg.github.com/:_authToken=<classic-token-with-read:packages>
  ```
  Then trigger a new deployment (Vercel applies env var changes only to subsequent deployments).

---

## 6. Visual regression failure after intentional token or component change

**Symptom:** `visual.yml` fails in PR with pixel diffs uploaded in the `visual-diffs` artifact.

**Resolution:**
1. Download the `visual-diffs` artifact and inspect `*.actual.png` and `*.diff.png` to confirm the change is intentional.
2. Do **not** generate baselines on macOS or Windows (font rasterisation differs from Ubuntu CI).
3. In GitHub Actions -> **Visual regression** -> **Run workflow**, select the PR branch and set `update = true`. The workflow regenerates and commits Linux baselines to `tools/visual/baseline/`.
