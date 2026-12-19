# 13 — Workspace sign-in (SSO)

Status: **partly built** (4 Dec 2026). D0 to D6 are on branch `feat/workspace-sso` of this repository: `@pongpakbn/auth`, the hub pages in `apps/workspace`, the registration `auth` block and the `registry:check` sign-in rule. D7 to D10 (vaultessed, riphsa, clovork, end-to-end) and the owner steps in 13.13 are open. It revises 11.2 ("no SSO") and 11.15 ("no
server, no sign-in") for `apps/workspace`, and fills in the growth path in 11.11 ("an OIDC provider; the registration gains
`clientId` and redirect URIs"). Work happens on branch `feat/workspace-auth` in each repository, never on `main`.

## 13.1 The idea in one paragraph

The Workspace becomes the one place where people sign in. **Supabase Auth in the existing vaultessed Supabase project**
becomes the workspace **identity provider**, with its **OAuth 2.1 / OpenID Connect server** turned on. The sign-in, register,
password reset and consent pages live in `apps/workspace` (https://wds-workspace.vercel.app), in the **default** brand. Every
project is a registered **OAuth client**. When a signed-out person opens a project, the project redirects them to the
Workspace. If they already have a Workspace session they come straight back without seeing a form; if not, they sign in once.
The project receives a short-lived access token (a normal Supabase JWT) and keeps it in its own `httpOnly` cookies on its own
domain. One package, `@pongpakbn/auth`, gives every project the same route protection, callback, sign-out and UI pieces, so
joining is configuration, not new auth code.

## 13.2 Goals and non-goals

Goals
- One account and one sign-in for every project in the Workspace; sign in once per browser.
- Every project that joins uses this sign-in. A project with its own login is "not adopted", like a project behind on the
  design system (11.7).
- Sign out once, signed out of every project.
- No open redirect: every redirect target is an exact, reviewed value.
- Existing vaultessed users keep their accounts, usernames, passwords and data. No user data is moved or copied.
- Per-project access: some projects are open to any workspace account, some only to listed members.
- Same visual language everywhere: the default brand on all Workspace auth pages, Thai first with English.

Non-goals (for now)
- Social sign-in (Google, Apple), passkeys and MFA. Supabase supports them; they can be added later on the Workspace pages only,
  without touching projects.
- Third-party (non-workspace) apps signing in with a workspace account. The consent screen exists but first-party clients skip it.
- Roles inside a project. A project gets the user id and a list of projects the user may enter; what the user may do inside is
  the project's own business.
- Native apps. The same OAuth flow supports them later (public client with PKCE).

## 13.3 Options considered

Shared cookies cannot work: the projects live on different `*.vercel.app` hosts, and `vercel.app` is on the Public Suffix List,
so no cookie can be shared across them even with a custom parent domain later.

| Option | Verdict | Why |
|---|---|---|
| **A. Supabase OAuth 2.1 server in the vaultessed project, login UI in `apps/workspace`** | **Chosen** | Same `auth.users` table, so every existing account and every RLS policy keeps working. Standard authorization code + PKCE, exact-match redirect URIs enforced by the provider, JWKS for verification, OIDC ID tokens. No new vendor, no new bill (sign-ins count toward MAU). |
| B. New, separate Supabase project only for identity | Rejected | Needs a user migration (password hashes, UUIDs). vaultessed data would stay in the old project, where RLS reads `auth.uid()` from that project's tokens, so its RLS breaks or needs a third-party-auth bridge. More moving parts for no gain today. |
| C. Hosted IdP (Clerk, Auth0, WorkOS) | Rejected for now | Cross-domain SSO is a paid tier on most; users must be migrated out of Supabase; vaultessed RLS would need Supabase third-party auth. Good fallback if A fails the spike (13.14, D0). |
| D. Build our own IdP or token relay in the Workspace (Auth.js provider, one-time codes in a table, tokens in URLs) | Rejected | We would own an authorization server: code storage, replay, PKCE, rotation, revocation. That is exactly what Supabase now ships. |
| E. Supabase session per project with the same Supabase URL, sign in on each project | Rejected | Works today, but it is N logins and N login pages, not SSO. |

Known caveat of A: the Supabase OAuth 2.1 server is in **beta**. The spike (D0) must confirm the parts this plan depends on
before any other work starts (marked "verify in D0" below).

## 13.4 Shape

```text
                         identity provider (one Supabase project: today's vaultessed project)
                         ┌─────────────────────────────────────────────────────────────────┐
                         │ auth.users (existing accounts)   OAuth 2.1 server (beta)        │
                         │ public.profiles (username)       /auth/v1/oauth/authorize       │
                         │ workspace.project_access         /auth/v1/oauth/token           │
                         │ custom access token hook         /auth/v1/.well-known/jwks.json │
                         │ OAuth apps: one confidential client per project per environment │
                         └───────────────┬───────────────────────────────▲─────────────────┘
               Site URL + Authorization  │                               │ code exchange, refresh
               Path = consent page       ▼                               │ (server to server)
 ┌────────────────────────────────────────────────┐        ┌─────────────┴──────────────────────────┐
 │ apps/workspace  (wds-workspace.vercel.app)     │        │ each project  (<project>.vercel.app)   │
 │ default brand on all auth pages                   │        │ @pongpakbn/auth                        │
 │ /login /register /forgot-password              │        │  proxy.ts: protect routes, refresh     │
 │ /reset-password /auth/confirm                  │  302   │  /auth/callback: code -> cookies       │
 │ /oauth/consent  (auto-approves workspace apps) │◄──────►│  /auth/logout: clear, go to hub        │
 │ /logout (sign out everywhere) /account         │        │  /auth/token: short token for browser  │
 │ hub session: Supabase cookie session, httpOnly │        │  cookies: __Host-wds-at, __Host-wds-rt │
 │ allowlist: data/auth-clients.generated.json    │        │  (httpOnly, Secure, SameSite=Lax)      │
 └──────────────────────┬─────────────────────────┘        └────────────────────────────────────────┘
                        │ registry:sync
 registry/projects/<id>.json  gains an "auth" block (client id, redirect URIs, access mode), reviewed by PR
```

## 13.5 Package: `@pongpakbn/auth`

New workspace package `packages/auth`, published with the fixed-version group like the others. Projects install it; the hub
uses its UI and core, and keeps hub-only server code inside `apps/workspace` (it is never published).

| Entry point | Runs in | Contents |
|---|---|---|
| `@pongpakbn/auth` | client / anywhere | Presentational UI components built only from `@pongpakbn/ui`, `@pongpakbn/icons`, `@pongpakbn/cat-avatars` and tokens (`AuthLayout`, `SignInScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen`, `ConsentScreen`, `AccessDeniedScreen`, `SignedOutScreen`, `AccountScreen`, `AccountMenu`), `AuthI18nProvider`, shared types (`AuthUser`, `WorkspaceSession`, `RegisteredProject`) |
| `@pongpakbn/auth/core` | anywhere | `isAllowedRedirect(url, allowlist)`, `sanitizeNextPath(path)`, PKCE and state helpers, cookie/policy helpers, `AuthConfigError` |
| `@pongpakbn/auth/config` | server | `defineProjectAuth()`, `readProjectAuthEnv(process.env, projectId)`, `defineHubAuth()`, `readHubAuthEnv()` |
| `@pongpakbn/auth/next` | Next.js 16 server | `createAuthRouteHandler(config)` (catch-all `/auth/[...action]` handler) and `createAuthRoutes(config)` (individual `login`, `callback`, `logout`, `token` handlers), `authProxy(request, config)` (composable with CSP middleware; `/wds-workspace.json` is always public), `applyAuthCookies()`, `getSession()`, `requireSession()`, `verifyJwt()` (JWKS cached; checks `iss`, `aud`, `exp`, `client_id`), `createAuthedFetch()`. Fails closed: production without config returns 503 |
| `@pongpakbn/auth/browser` | client | Browser token/session helpers for apps calling authenticated APIs or Supabase data clients |
| `@pongpakbn/auth/hub` | `apps/workspace` server | Hub-only Supabase OAuth consent, global logout, and session helpers |

Dependencies: `jose`. Peers: `@pongpakbn/themes`, `react@19`, `react-dom@19`.

Project configuration (one object, read from env, validated at startup):

```ts
// src/lib/auth.ts in a project
import { defineProjectAuth, readProjectAuthEnv } from '@pongpakbn/auth/config';

const env = readProjectAuthEnv(process.env, 'riphsa');
export const authConfig = env
  ? defineProjectAuth({
      ...env,
      protectedPaths: ['/'],
      publicPaths: ['/api/health', '/wds-workspace.json'],
    })
  : null;
```

Catch-all route handler (`src/app/auth/[...action]/route.ts`):

```ts
import { createAuthRouteHandler } from '@pongpakbn/auth/next';
import { authConfig } from '@/lib/auth';

export const { GET, POST } = createAuthRouteHandler(authConfig);
```

## 13.6 Sign-in flow

```text
 browser                 project (riphsa)              Supabase IdP                 apps/workspace
   │ GET /review            │                             │                             │
   ├───────────────────────►│ proxy: no valid __Host-wds-at, no usable refresh token    │
   │                        │ make state, code_verifier; set __Host-wds-tx (10 min):    │
   │                        │ { state, verifier, next:"/review" }                       │
   │◄─ 302 authorize ───────┤                             │                             │
   │ GET /auth/v1/oauth/authorize?client_id&redirect_uri&response_type=code             │
   │     &code_challenge&code_challenge_method=S256&state&scope=openid email profile    │
   ├─────────────────────────────────────────────────────►│ redirect_uri exact match    │
   │◄─ 302 Site URL + /oauth/consent?authorization_id ────┤                             │
   ├───────────────────────────────────────────────────────────────────────────────────►│
   │                        │                             │   no hub session: 302 /login?next=/oauth/consent?...
   │                        │                             │   (username + password, once)
   │                        │                             │   hub session present:
   │                        │                             │◄─ getAuthorizationDetails ──┤
   │                        │                             │   client is a workspace app, user may enter it
   │                        │                             │◄─ approveAuthorization ─────┤ (no screen shown)
   │◄─ 302 redirect_url = https://riphsa.vercel.app/auth/callback?code&state ───────────┤
   ├───────────────────────►│ check state = __Host-wds-tx │                             │
   │                        ├─ POST /oauth/token (code, verifier, client secret) ──────►│
   │                        │◄─ access_token, refresh_token, id_token ─┤                │
   │                        │ verify token; set __Host-wds-at, __Host-wds-rt; delete tx │
   │◄─ 302 /review ─────────┤                             │                             │
```

Rules
- Every project is a **confidential** client (all have a server on Vercel): code exchange and refresh happen server-side
  with the client secret **and** PKCE. Tokens never appear in a URL and never in `localStorage`.
- Consent: the hub auto-approves a client only when it appears in `auth-clients.generated.json` (a registered workspace
  project) **and** the user may enter it (13.9). Any other client gets the `ConsentScreen`; a user without access gets
  `AccessDenied` and the hub calls `denyAuthorization`. When Supabase reports the client as already consented, the page
  follows the returned `redirect_url` directly.
- Username login stays: the hub's server action maps username to email with the existing `login_email_for_username` RPC
  (service role, server-only), with vaultessed's equal-cost behaviour for unknown usernames. Registration, email
  confirmation and password reset move to the hub (the Supabase Site URL points there).
- `next` is always a relative path checked with `sanitizeNextPath`, on both sides.

## 13.7 Session and token model

| Session | Where | Lifetime | Notes |
|---|---|---|---|
| Hub session (the "SSO session") | `wds-workspace.vercel.app`, `@supabase/ssr` cookies set `httpOnly` (the hub uses server actions only) | Until sign-out (Supabase refresh token); time-box and inactivity limits are a Supabase Pro setting | The only session that can approve a sign-in |
| Project session | each project, `__Host-wds-at` (access token) and `__Host-wds-rt` (refresh token), `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/` | Access token: recommend **600 s** (today 3600 s); refresh token: until revoked | One OAuth grant per user and project |
| Transaction | `__Host-wds-tx` | 10 min, deleted at callback | `Lax` is sent on the top-level GET back from the hub |

- The proxy verifies the access token **locally** (JWKS, no network call per request). If it is expired and a refresh token
  exists, it refreshes once, writes both cookies and continues. Refresh is single-flight per request; concurrent tabs rely on
  Supabase's refresh-token reuse interval (verify in D0).
- `requireUser({ live: true })` calls the UserInfo endpoint for sensitive actions (delete, import, spend), so a revoked
  session is refused at once instead of after up to 10 minutes.
- Required token claims checked by the package: `iss` = `https://<ref>.supabase.co/auth/v1`, `aud` = `authenticated`,
  `client_id` = this project's client id (a token issued to another project is refused), and for `members` projects
  `wds_projects` contains this project id.
- On `localhost` (dev) the `__Host-` prefix is dropped when the origin is not `https`; the names are otherwise identical.
- Browser-side data access (vaultessed only): `/auth/token` returns the current access token (refreshing if needed) to a
  same-origin `fetch` with a custom header; it is held in memory by the supabase-js `accessToken` callback. The refresh token
  never reaches JavaScript. This is stricter than today, where `@supabase/ssr` keeps the refresh token in a script-readable cookie.

## 13.8 Sign-out everywhere

One meaning in v1: **Sign out = signed out of every project, on every device.** It is simple, matches the goal, and
avoids per-browser session tracking. A per-device "sign out here only" is a later addition (13.15).

```text
 project: SignOutButton -> POST /auth/logout
   1. delete __Host-wds-at, __Host-wds-rt
   2. 303 https://wds-workspace.vercel.app/logout?client_id=<id>&return_to=<url>
 hub /logout:
   3. return_to must equal one of that client's postLogoutRedirectUris (exact), else return to /login
   4. supabase.auth.oauth.listGrants() -> revokeGrant(clientId) for each   (kills every project's refresh tokens)
   5. supabase.auth.signOut({ scope: 'global' })                         (kills hub sessions on all devices)
   6. clear hub cookies, 303 return_to  ->  project is signed out and lands on its public page or the hub login
 other projects, other tabs:
   7. next request: access token still valid for at most 600 s; next refresh fails -> redirect to authorize
      -> no hub session -> hub login. Sensitive actions (requireUser live) fail immediately.
```

- Step 4 uses the documented `revokeGrant`, which "immediately invalidates all active sessions and refresh tokens for that
  client". Whether step 5 alone already covers OAuth sessions is not documented (verify in D0; keep step 4 either way).
- Signing out from the hub's own header runs steps 4 to 6 with `return_to` = hub `/login`.
- Logout CSRF (a third-party page forcing a sign-out) is accepted as low impact; it cannot sign anyone in.

## 13.9 Who may enter which project

Registration is open (vaultessed is a public app), so "has an account" is not enough for every project: riphsa can overwrite
its corpus and spend the Gemini budget.

- Each registration declares `access`: `open` (any workspace account: vaultessed, clovork) or `members` (riphsa).
- Members live in the identity project: table `workspace.project_access (user_id, project_id, role, granted_at)`, writable
  only by the service role. No admin UI in v1; the owner adds rows with SQL (13.13, user step).
- A **custom access token hook** adds `wds_projects: string[]` to every token, including OAuth tokens and refreshes. The
  consent page checks the same table before approving. Removing a member takes effect at the next refresh (at most 600 s),
  or at once with `revokeGrant` for that user and client.
- RLS isolation: Supabase states OAuth tokens have the same data access as normal session tokens. So a token issued to riphsa
  could read vaultessed tables through PostgREST if riphsa's server were compromised. Fix in the vaultessed migration: one
  `AS RESTRICTIVE` policy per vaultessed table that also requires `workspace.token_client_is('vaultessed')` (the function
  reads `auth.jwt()->>'client_id'` and a `workspace.clients` mapping table). Hub session tokens and other projects' tokens
  then see no vaultessed rows.

## 13.10 Redirect allowlist (no open redirect)

Three checks, each exact:

| Redirect | Allowed values | Enforced by |
|---|---|---|
| IdP to project callback | the client's registered redirect URIs, exact and complete (no wildcards) | Supabase OAuth server |
| Hub `return_to` after sign-out, hub links back to a project | the client's `postLogoutRedirectUris` and `appUrl`, exact string compare after `new URL()` normalisation; `https:` only (`http://localhost:<port>` only in the dev allowlist) | `isAllowedRedirect` with `apps/workspace/data/auth-clients.generated.json` |
| `next` inside one site (hub `/login?next=`, project callback) | relative path only: starts with one `/`, no `//`, no `\`, no `%5c`, no control characters | `sanitizeNextPath` (existing vaultessed logic) |

- The allowlist is generated by `registry:sync` from the **registration** files only, never from a project's manifest:
  registrations are reviewed by PR (11.4), manifests are published by the projects themselves.
- Unit tests must cover at least: `//evil.com`, `/\evil.com`, `/%5cevil.com`, `https://evil.com`, `https://riphsa.vercel.app.evil.com`,
  `https://user@evil.com`, `https://riphsa.vercel.app:444/`, `http://` instead of `https://`, a trailing-slash variant, tab and
  newline injection, upper-case host.

## 13.11 How a project joins

1. **Registration** (this repo, one PR): add an `auth` block. Schema change in `registry/schema/registration.schema.json`.

   ```json
   {
     "$schema": "../schema/registration.schema.json",
     "id": "riphsa",
     "status": "active",
     "manifestUrl": "https://riphsa.vercel.app/wds-workspace.json",
     "repo": "https://github.com/Pongpakbn/riphsa",
     "registeredAt": "2026-11-23",
     "auth": {
       "access": "members",
       "clients": {
         "production": {
           "clientId": "<from Supabase OAuth Apps>",
           "redirectUris": ["https://riphsa.vercel.app/auth/callback"],
           "postLogoutRedirectUris": ["https://riphsa.vercel.app/"]
         },
         "development": {
           "clientId": "<dev client>",
           "redirectUris": ["http://localhost:3000/auth/callback"],
           "postLogoutRedirectUris": ["http://localhost:3000/"]
         }
       }
     }
   }
   ```

   The client id is public; the secret never enters git. The redirect URIs here must equal those in Supabase; `registry:check`
   cannot read Supabase, so a mismatch shows up as an IdP error in the first sign-in (documented in the guide).
2. **Supabase** (owner): create one confidential OAuth client per environment with exactly those URIs.
3. **Project**: install `@pongpakbn/auth`, add `src/lib/auth.ts` (13.5), wire `src/proxy.ts` (`authProxy` + `applyAuthCookies`) and the catch-all route handler `src/app/auth/[...action]/route.ts` (`createAuthRouteHandler`, or mount `createAuthRoutes` on individual routes), put `AccountMenu` in the app header, and remove any own login pages (keep their routes as 308 redirects to `/`). Ensure `/wds-workspace.json` stays public (never redirected by auth middleware).
4. **Env** (names in `.env.example`, values in Vercel): `WDS_AUTH_APP_URL`, `WDS_AUTH_HUB_URL`, `WDS_AUTH_ISSUER_URL`, `WDS_AUTH_CLIENT_ID`, `WDS_AUTH_CLIENT_SECRET` (server only), and optionally `WDS_AUTH_ALLOWED_USER_IDS`. Run `node tools/registry/onboard.mjs --id <id> --url <https://...> --repo <https://...>` in `work-space` to provision the OAuth client, grant package access, and generate `registry/projects/<id>.json`.
5. **Manifest**: `npx wds-manifest` (from `@pongpakbn/workspace-kit`) emits `"auth": { "provider": "workspace", "packageVersion": "..." }` and `"compliance": { ... }` automatically when `@pongpakbn/auth` is installed. The Workspace portal shows Sign-in and Design compliance per project.
6. **Enforcement**: a registration a branch **adds** without an `auth` block fails `registry:check` at once. An existing `active` registration without one is a warning until `requiredFrom` in `registry/auth-policy.json` (active since `2026-12-10`), and an error from that day on. Design system adoption is similarly governed by `registry/design-policy.json` (`designProblem` in `tools/registry/lib.mjs`).
7. Docs: a new section "Sign-in" in `docs/guides/joining-the-workspace.md` with these steps, a working reference (riphsa,
   the smallest), the checklist line, and the known problems (redirect mismatch, preview URLs, clock skew).

Preview deployments: exact redirect URIs cannot match Vercel's random preview hosts. v1: a third `preview` client per project
registered for the stable branch alias of `feat/workspace-auth` only; any other preview fails closed with a clear message.

## 13.12 Changes per repository

**apps/workspace**
- Drop `output: 'export'` (revision of 11.15). Registry, tokens and illustrations pages stay statically pre-rendered
  (`generateStaticParams`); auth routes are dynamic. `vercel.json`: framework `nextjs`, default output. `workspace:build`
  builds Storybook into `apps/workspace/public/storybook/` (git-ignored) before `next build`, so `/storybook/` keeps working.
- New routes: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/confirm` (email links), `/oauth/consent`,
  `/logout`, `/account` (display name, password change, delete account: deleting the identity deletes it for every project,
  so it moves here from vaultessed), plus a CSP like the projects'.
- All auth pages render with `data-brand="default"` regardless of the hub's brand switcher. Light and dark, Thai and English.
- Hub registry pages stay public in v1 (they show only what manifests already publish); open decision 13.15.

**vaultessed** (migration keeping existing users)
- Identity: same Supabase project, same `auth.users`, same UUIDs, same `profiles.username`. No row is moved, copied or rewritten.
- Code: `src/proxy.ts` composes `auth.proxy` with its CSP; `src/app/login|register|forgot-password|reset-password` become
  308 redirects (bookmarks keep working); `src/components/auth/*` and the username actions move to the hub (via
  `@pongpakbn/auth/ui`); `src/app/auth/callback` becomes the package handler; `lib/supabase/server.ts` and `client.ts` become
  the `@pongpakbn/auth/supabase` data clients (the 5 server and 6 browser call sites keep their shape); `auth-provider.tsx`
  drops `onAuthStateChange` for the server-fed `WorkspaceSessionProvider`; `api/account/delete` moves to the hub.
- Migrations (still authored in `vaultessed/supabase/migrations`, the one migration history for this database): `workspace`
  schema, `workspace.project_access`, `workspace.clients`, `workspace.token_client_is()`, the access token hook function, the
  restrictive client policies (13.9).
- Users: after the deploy, the old `sb-*` cookies are ignored and cleared; each user signs in once on the hub with the same
  username and password. Nothing else changes for them.

**riphsa**
- Replace the `APP_PASSWORD` lock (`lib/auth.ts`, `proxy.ts`, `/login`, `auth-guard.ts`) with the package; `assertAuthed`
  becomes `requireUser({ live: true })` for import, export and Gemini actions. Keep its fail-closed 503 behaviour (the
  package does the same). `access: members`. Data stays in Neon; it has no per-user rows, so nothing migrates.
- Remove `APP_PASSWORD` only after the SSO deploy is verified (user step).

**clovork**
- Browser-only, `access: open`. Protect `/timer`; `/api/health` and static PWA files stay public. The service worker serves
  cached pages offline without the proxy, which is acceptable (no server data). Sign-in needs a connection.

## 13.13 What the owner must do to go live

The plan changes no external account, env var or data. These steps are the owner's, in this order:

1. Decide the open questions in 13.15.
2. Supabase (vaultessed project): enable **OAuth Server**; set **Authorization Path** `/oauth/consent`; set **Site URL** to
   `https://wds-workspace.vercel.app` and add its redirect URLs; update the email templates (confirm, reset) to the hub's
   `/auth/confirm`; move JWT signing to an **asymmetric key** (ES256 or RS256; required for `openid` ID tokens), keeping the
   legacy key for verification during rotation so current sessions survive; optionally lower access token expiry to 600 s;
   optionally enable CAPTCHA (Turnstile) for sign-in and sign-up.
3. Apply the new migrations to production; enable the **custom access token hook**; insert your own row into
   `workspace.project_access` for riphsa; fill `workspace.clients`.
4. Create the OAuth clients (production, development, preview alias) per project; put client ids in the registration PR.
5. Vercel env vars: hub (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and
   each project (`WDS_AUTH_*`, `WDS_HUB_URL`). Change the hub Vercel project to the Next.js framework preset.
6. Merge and deploy in order: hub, vaultessed, riphsa, clovork. Rollback: Vercel instant rollback per project; the Supabase
   settings stay compatible with the old vaultessed build except that new email links point at the hub.
7. Tell vaultessed users they will be asked to sign in once.
8. After verification: remove `APP_PASSWORD` from riphsa; set the `registry:check` cut-off date.

## 13.14 Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Supabase OAuth server is beta; undocumented details (global sign-out coverage, hook on refresh, refresh reuse) | Flow breaks or changes | D0 spike against a local Supabase before any other task; fallback option C. Pin `@supabase/supabase-js` and test the flow in CI against the local stack |
| One identity project also holds vaultessed data | A bug in identity migrations can touch finance data; one project's outage stops every sign-in | Identity tables in their own `workspace` schema; restrictive client policies; migrations reviewed like data migrations; move identity out later only if a second data project needs it |
| A compromised project server holds user tokens with Supabase data access | Data read across projects | `client_id` check in the package and restrictive RLS (13.9); short access tokens |
| Open registration plus open projects | Strangers enter `members` projects | `access: members`, hook claim, consent check |
| Revocation delay with local verification | Up to 600 s after sign-out | `requireUser({ live: true })` on sensitive actions; shorter expiry if needed |
| Server-side sign-in from Vercel IPs | Supabase rate limits hit all users at once, brute force not tied to the person | CAPTCHA, hub-side per-username backoff, equal-cost unknown-username path |
| Static-to-server change of `apps/workspace` | Build, Storybook path or nightly sync breaks | Separate PR inside the branch, with the existing tests and a preview check of `/`, `/projects/<id>/`, `/tokens/`, `/storybook/` |
| Preview deployments cannot sign in | Harder reviews | Preview client for the branch alias; fail closed with a message elsewhere |
| Site URL change | Old vaultessed build sends reset links to the hub | Deploy hub before switching Site URL; switch at cut-over |
| One sign-out signs out every device | Surprise for users | Say so on the button ("Sign out on all devices"); per-device later |
| Thai copy and error mapping drift | Confusing messages | Port vaultessed's `authErrorMessage` into the package with its tests |

## 13.15 Open decisions (for the owner)

1. Hub pages: stay public (default in this plan) or require sign-in too?
2. Sign-in identifier: username only (today's vaultessed behaviour, default) or username or email?
3. Who may register: anyone (default, keeps vaultessed public) or invite-only?
4. Sign-out scope: all devices (default v1) or add "this device only" later?
5. Access token lifetime: 600 s (recommended) or keep 3600 s?

## 13.16 Tasks

Designer (default brand, Thai and English, light and dark, WCAG 2.1 AA, icons only, no emoji)
- G1. Auth page layout in the default brand: `AuthCard` frame with workspace mark, title, form, footer links; mobile first.
- G2. Screens: login, register, check your email, forgot password, reset password, password changed, consent (third-party
  only), access denied ("You do not have access to RiPhSa", switch account, back to Workspace), signing-in interstitial
  ("Signing you in to <project>"), signed out, sign-in error (callback failed, misconfigured), account page.
- G3. `AccountMenu` for project headers (avatar from `@pongpakbn/cat-avatars` or initials, name, "Workspace", "Sign out on all
  devices"); works inside each project's own brand.
- G4. Copy deck th/en, reusing vaultessed's Thai messages where they exist.
- G5. Icons: `lock`, `log-out`, `user`, `mail`, `eye`, `eye-off` exist; propose `log-in` and `shield-check` for `@pongpakbn/icons`.
- G6. Review the Storybook stories of `@pongpakbn/auth/ui` in the default brand, light and dark.

Developer (branch `feat/workspace-auth` in every repo; no push to `main`, no deploy, no cloud Supabase changes)
- D0. **Spike, gate for everything else**: local Supabase CLI (`[auth.oauth_server] enabled = true`, asymmetric key) in a
  throwaway copy; prove auto-approve, code exchange with PKCE and secret, refresh and rotation, hook claims on OAuth tokens and
  refreshes, `revokeGrant` and global sign-out killing project refresh tokens, UserInfo refusing a revoked session, and RLS
  with OAuth tokens. Write the findings into 13.17 of this doc. Stop and report if any fails.
- D1. Scaffold `packages/auth` (tsup or the repo's build, vitest, exports map, changeset, Storybook wiring).
- D2. Core: `sanitizeNextPath`, `isAllowedRedirect` (13.10 test list), PKCE and state, `verifyAccessToken` with JWKS cache and clock skew.
- D3. Next adapter: `createWorkspaceAuth`, composable proxy, callback, logout, token handlers, cookie helpers, refresh,
  fail-closed config check; tests with mocked IdP.
- D4. UI components from G1 to G3, with stories (play + axe) in the default brand.
- D5. Registry: schema `auth` block, `registry:sync` writes `auth-clients.generated.json`, `registry:check` rule, tests.
- D6. `apps/workspace`: leave static export, Storybook into `public/`, `vercel.json`, CSP, auth routes, consent logic, username
  sign-in action (port from vaultessed with tests), global logout, account page, default scope.
- D7. vaultessed (its own `feat/workspace-auth`): migrations from 13.12, proxy composition, redirects for old pages, data
  clients, provider swap, move delete-account; existing tests green.
- D8. riphsa: replace the password lock, `requireUser({ live: true })` on sensitive actions, e2e updated.
- D9. clovork: protect `/timer`, keep PWA files public, e2e updated.
- D10. End-to-end: Playwright across hub (4320), vaultessed (4000), riphsa (3000) on the local Supabase: sign in once, enter all
  three, sign out in one, refused in the others; open-redirect attempts refused.
- D11. Docs: joining guide "Sign-in" section and checklist line, README table rows for 11 to 13, update 11.2 and 11.15 notes,
  `.env.example` names in every repo.

Order: D0, then D1 to D3 and G1 to G4 in parallel, then D4 to D6, then D7 to D9, then D10 and D11.

## 13.17 Spike findings

D0 ran on 2026-12-04 against a throwaway local Supabase stack. Result: **PASS** for every required item and for all three unknowns. Three practical constraints change how D1-D3 must be built and are recorded under "Constraints for D1-D3" below; none is a failure of a D0 item.

### Environment

- Docker 29.4.3; Supabase CLI 3.5.0 via `npx --yes supabase@latest`; GoTrue v2.199.0; Postgres 17.12.0.006.
- Throwaway folder: `C:\Users\Max\Documents\wds-auth-spike`. Nothing was pushed, deployed, or pointed at the cloud project; the signing key and database exist only there.
- `supabase/config.jsonc`: `auth.oauth_server.enabled = true`; `auth.signing_keys_path = "./signing_keys.json"` (fresh RSA-2048 JWK, RS256); `auth.jwt_expiry = 600`; `auth.site_url = "http://127.0.0.1:54330"`; callback in `auth.additional_redirect_urls`; `auth.hook.custom_access_token` = `pg-functions://postgres/public/custom_access_token_hook`.
- Container defaults confirmed: `GOTRUE_JWT_EXP=600`, `GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED=true`, `GOTRUE_SECURITY_REFRESH_TOKEN_REUSE_INTERVAL=10`.
- Discovery (`GET /auth/v1/.well-known/openid-configuration`) advertised `authorization_code` and `refresh_token` only, RS256 ID tokens, and the authorize, token, userinfo and JWKS endpoints.
- Harness: `spike.mjs` in the spike folder; 37 assertions, `SUMMARY 37/37 passed`. The harness and all fixtures are throwaway and are not part of the repo.

### Required checks

| # | Check | Result | Observed |
|---|---|---|---|
| 1 | Auto-approve for workspace clients | PASS | Hub can approve programmatically with the user's session; a later authorization for the same user and client is auto-approved by remembered consent |
| 2 | Code exchange with PKCE and client secret | PASS | 200 with access, refresh and ID tokens; wrong verifier returns 400 `invalid_grant`; missing secret returns 400 |
| 3 | Refresh and rotation | PASS | 200; both access and refresh tokens rotate |
| 4 | Hook claims on OAuth access tokens | PASS | `wds_projects` and `wds_client` present on the exchange |
| 5 | Hook claims on OAuth refreshes | PASS | Same claims present on `token_refresh` |
| 6 | `revokeGrant` kills project refresh tokens | PASS | 204; the OAuth refresh then returns 400 and UserInfo 403 |
| 7 | Global `signOut` kills project refresh tokens | PASS | 204; OAuth refresh 400, UserInfo 403, hub refresh 400 |
| 8 | UserInfo refuses a revoked session | PASS | 403 after both `revokeGrant` and global sign-out, while the JWT is still unexpired |
| 9 | RLS with OAuth tokens | PASS | 1 row for the mapped client; 0 for the hub session; 0 for a different client |

### Unknowns

| Unknown | Answer | Evidence |
|---|---|---|
| Does global `signOut` end OAuth sessions? | Yes | OAuth refresh 400 and UserInfo 403 immediately after `POST /logout?scope=global` |
| Does the token hook run on OAuth refreshes? | Yes | Hook event has `authentication_method = token_refresh` and carries `client_id` |
| Refresh-token reuse across tabs | Safe one rotation behind; safe within 10 s beyond that; later reuse is rejected and marks the family revoked | See "Refresh-token reuse" below |

### Consent and auto-approve

- First authorization for a user and client: `GET /oauth/authorize` returns 302 to `{site_url}/oauth/consent?authorization_id=...`. The authorize redirect points at the app, not at the Auth API, so the consent page is a hub route as planned.
- The app must `GET /oauth/authorizations/{id}` before posting consent. A bare `POST .../consent` returns 404; the details GET establishes the authorization.
- With no prior consent, the details response contains the client and scope only. `POST /oauth/authorizations/{id}/consent` with `{"action":"approve"}` returns `redirect_url` with the code and the original `state`.
- After one approval, the same user and client is auto-approved: the next details GET returns `redirect_url` with the code directly and no consent POST is needed. This is the mechanism D6 can use for workspace clients.
- Deny works for a client with no remembered consent: `{"action":"deny"}` returns `error=access_denied` in the redirect. A client with remembered consent is already approved, so there is nothing to deny.
- Consequence: the server does not auto-approve a brand-new client on its own. For a workspace client the hub must either post `approve` silently or rely on remembered consent. That is still an auto-approve from the user's point of view, and it is the path D6 should implement.

### Token exchange, refresh and revocation

- Exchange: `POST /auth/v1/oauth/token`, form-encoded, with `grant_type=authorization_code`, `code`, `redirect_uri`, `client_id`, `client_secret`, `code_verifier`. Returns `access_token` (RS256), `refresh_token`, `id_token`, `expires_in=600`.
- Access token claims included `iss`, `aud=authenticated`, `sub`, `client_id`, `scope`, `session_id` and `role`; the ID token used `aud=client_id`.
- Refresh: `POST /auth/v1/oauth/token` with `grant_type=refresh_token`, the refresh token and client credentials. Returns a new access token and a new refresh token.
- `DELETE /auth/v1/user/oauth/grants?client_id=<id>` with the user's session returned 204. The project refresh token then returned 400 and UserInfo 403.
- `POST /auth/v1/logout?scope=global` with the user's session returned 204. The project refresh token returned 400, UserInfo 403, and the hub session's own refresh also returned 400. Global sign-out therefore covers OAuth sessions.

### Custom access-token hook

- Observed event shape: top-level `user_id`, `claims`, `metadata` and `authentication_method`; `client_id` is inside `claims`, not at the top level.
- Code exchange: `authentication_method = oauth_provider/authorization_code`, `claims.client_id` present.
- Refresh: `authentication_method = token_refresh`, `claims.client_id` present.
- The hook can read `event -> 'claims' ->> 'client_id'` and add custom claims. `wds_projects` and `wds_client` survived the refresh.
- GoTrue already puts `client_id` in OAuth access tokens, so the hook is only needed for app-specific claims; the built-in claim is enough for the RLS client check.

### RLS with OAuth tokens

- PostgREST accepted the OAuth access token as a Bearer token. A policy using `auth.uid()` and a client mapping returned the user's row only for the mapped client.
- The hub password session, which has no `client_id`, saw 0 rows. A token exchanged for a different client also saw 0 rows.
- The check used `auth.jwt() ->> 'client_id'`, so no custom claim is required for client isolation. Custom claims are convenient for application logic but are not a security boundary.
- RLS cannot see a revocation before the JWT expires. This is the known 600 s window already listed in 13.14; `requireUser({ live: true })` on sensitive actions remains necessary.

### Refresh-token reuse across tabs

- One rotation behind (the reused token is the direct parent of the current one): always accepted, and the server returns the current active refresh token without issuing a new one. There is no time limit on this case. This covers the ordinary tab that lost the response.
- Two or more rotations behind: accepted inside the 10 s reuse interval; after it, 400 `RefreshTokenAlreadyUsed` and the whole family is marked revoked.
- Caveat: family revocation is not an immediate kill. Revocation sets the current token's `updated_at` to now, which reopens the 10 s reuse window; the holder of the current token can refresh once and continue with a new token. In the spike the session survived a detected late reuse. Do not use rotation failure as the sign-out kill; use `revokeGrant` (one client) or `signOut({ scope: 'global' })` (all sessions), which are immediate.
- Consequence for D3: tabs must share and synchronize the refresh token (storage event or BroadcastChannel) instead of each refreshing independently. A tab more than one rotation behind after 10 s will get 400; it should reload the session from shared storage rather than sign the user out.

### Constraints for D1-D3

1. The consent page must call the details endpoint before the consent POST, and must handle the auto-approved case where the details response already contains `redirect_url`.
2. Do not treat a 400 from refresh as a hard sign-out. It can be a stale tab. Sign-out is `revokeGrant` or global `signOut`; refresh failure should first re-read shared storage.
3. The hook must be `stable` and must not write to the database. Read `client_id` from `claims`, not from the event top level.

### Commands used

```powershell
cd C:\Users\Max\Documents\wds-auth-spike
npx --yes supabase@latest init
# edit supabase/config.jsonc: oauth_server.enabled, signing_keys_path, jwt_expiry, site_url, custom_access_token hook
npx --yes supabase@latest start
npx --yes supabase@latest status -o json

$s = npx --yes supabase@latest status -o json | ConvertFrom-Json
$env:ANON_KEY = $s.ANON_KEY
$env:SERVICE_ROLE_KEY = $s.SERVICE_ROLE_KEY
$env:SECRET_KEY = $s.SECRET_KEY
node spike.mjs
```

Endpoint calls exercised by the harness:

```text
GET  /auth/v1/.well-known/openid-configuration
GET  /auth/v1/oauth/authorize?response_type=code&client_id=...&redirect_uri=...&scope=...&code_challenge=...&code_challenge_method=S256&state=...
GET  /auth/v1/oauth/authorizations/{id}                  (user access token)
POST /auth/v1/oauth/authorizations/{id}/consent          (action: approve | deny)
POST /auth/v1/oauth/token                                (authorization_code, PKCE + client_secret)
POST /auth/v1/oauth/token                                (refresh_token)
GET  /auth/v1/oauth/userinfo                             (Bearer access token)
DELETE /auth/v1/user/oauth/grants?client_id=...          (user access token)
POST /auth/v1/logout?scope=global                        (user access token)
POST /auth/v1/admin/oauth/clients                        (service secret)
GET  /rest/v1/oauth_docs                                 (OAuth access token, RLS check)
```

No required item failed, so D1 may start. The constraints above are design inputs, not blockers.
