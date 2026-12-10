# Joining the Workspace

How a new project starts on the Workspace Design System and shows up on the Workspace site
(https://wds-workspace.vercel.app). Follow the steps in order. A working reference for every step is
[vaultessed](https://github.com/Pongpakbn/vaultessed); the reasoning behind the rules is in
[11 Workspace registry](../architecture/11-workspace-registry.md).

## What you get

| Package | What it gives the project |
|---|---|
| `@pongpakbn/tokens` | every colour, type style, radius, shadow and motion value as CSS variables and Tailwind utilities, per brand and light/dark |
| `@pongpakbn/ui` | 60+ React components (Button, Field, Dialog, DataTable, Sidebar, Toast, charts ...) styled only with tokens, keyboard and screen-reader tested |
| `@pongpakbn/icons` | the only icon set; never use emoji |
| `@pongpakbn/illustrations` | drawings for empty and error states |
| `@pongpakbn/fonts` | self-hosted Inter + Noto Sans Thai |
| `@pongpakbn/themes` | optional: ThemeProvider, no-flash script, cookie reader |
| `@pongpakbn/auth` | Workspace SSO: route handler (`createAuthRouteHandler`), `authProxy`, `AccountMenu` |
| `@pongpakbn/workspace-kit` | CLI for child repos: `wds-init`, `wds-manifest`, `wds-check` |

For architecture standards (layered structure, API versioning, naming conventions, security, and local dev), see
[14 App architecture standards](../architecture/14-app-architecture-standards.md).

Browse the components in `packages/ui/src/components` (or `packages/ui/README.md`) before building anything yourself.

## 0. Fast path: scaffold & onboard with CLIs

1. **In this repo (`work-space`)**, provision the OAuth client, package access, and registration file:
   ```bash
   node tools/registry/onboard.mjs --id <id> --url https://<project>.vercel.app --repo https://github.com/Pongpakbn/<repo> --dry-run
   # remove --dry-run once env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are set
   ```
2. **In the new project repo**, scaffold CSS, layout, lint configs, auth routes, manifest config, and CI workflow:
   ```bash
   npx @pongpakbn/workspace-kit init --id <id>
   ```
3. Before every PR, run `npx wds-check` (and wire `Pongpakbn/work-space/.github/workflows/reusable-project-ci.yml@main` in GitHub Actions).

The sections below document every piece that `wds-init` configures.

## 1. Install from GitHub Packages

The packages are private on GitHub Packages. In the project:

```ini
# .npmrc (committed)
@pongpakbn:registry=https://npm.pkg.github.com
```

On each machine, put a GitHub token with `read:packages` in `~/.npmrc`, never in the project:

```ini
//npm.pkg.github.com/:_authToken=<token>
```

- **GitHub Actions:** use the workflow's own `GITHUB_TOKEN` (`permissions: packages: read`, passed as
  `NODE_AUTH_TOKEN` to `actions/setup-node`). For that to work, give the new repo **Read** access in each
  `@pongpakbn/*` package's settings on GitHub, under **Manage Actions access**. The page also has a **Manage Codespaces
  access** section that looks the same; access added there does not reach CI. Do it again for every `@pongpakbn/*`
  package the project adds later (the lint packages too): access is per package, not per scope. A missing one shows up
  in CI as `403 Forbidden ... permission_denied: read_package` on that package, while your own machine installs fine.
- **Vercel:** set the env var `NPM_RC` (Production and Preview) to the whole `.npmrc` content, registry line and token
  line. Vercel does not read `NODE_AUTH_TOKEN`. See vaultessed's `DEPLOY.md`.

Pin exact versions, all `@pongpakbn/*` packages on the **same** version (they release as one group):

```json
"@pongpakbn/tokens": "0.14.0",
"@pongpakbn/ui": "0.14.0",
"@pongpakbn/icons": "0.14.0",
"@pongpakbn/fonts": "0.14.0"
```

The lint packages (`@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`) have their own versions and are dev
dependencies.

## 2. CSS

For new projects on the house brand (`mono`), use the single-import preset:

```css
@import "tailwindcss";
@import "@pongpakbn/tokens/preset/mono.css";     /* base + mono + locale-th + strict Tailwind theme */
@import "@pongpakbn/ui/styles.css";
@import "@pongpakbn/auth/styles.css";
@import "@pongpakbn/fonts/styles.css";
```

If you need a different brand (`mono` is Refined Mono, the house brand; `default` is Teal) or the migration compatibility theme (`theme-compat.css`), import the pieces explicitly in this order:

```css
@import "tailwindcss";
@import "@pongpakbn/tokens/css/base.css";
@import "@pongpakbn/tokens/css/mono.css";          /* your one brand */
@import "@pongpakbn/tokens/css/locale-th.css";     /* Thai line heights; skip for English-only */
@import "@pongpakbn/tokens/tailwind/theme.css";    /* new project: token utilities only */
@import "@pongpakbn/ui/styles.css";
@import "@pongpakbn/auth/styles.css";
@import "@pongpakbn/fonts/styles.css";
```

- New project: use `preset/mono.css` (or `theme.css`). It removes Tailwind's default palette, so `bg-blue-500` fails to compile and only
  token utilities (`bg-background-canvas`, `text-text-secondary`, `p-inset-md`) work.
- Moving an existing project over: use `theme-compat.css` instead. It keeps Tailwind's standard spacing (`p-4`, `gap-2`)
  so pages keep working while colours, type, radius and shadows move to tokens.

## 3. Root layout

```tsx
import { WdsProvider } from "@pongpakbn/ui";

<html lang="th" data-brand="mono" data-theme="light" suppressHydrationWarning>
  <body>
    <WdsProvider lang="th" currency="THB">{children}</WdsProvider>
  </body>
</html>
```

- `data-brand` must match the brand bundle imported in step 2.
- `data-theme` is `light` or `dark`. Set it before first paint (server cookie or inline script) so dark mode never flashes;
  `@pongpakbn/themes` ships both.
- `WdsProvider lang` sets the language of the components' built-in text (close buttons, pagination, empty states).
- `WdsProvider currency` (ISO 4217) is the app's money currency for components that show amounts (`SignedAmount`).
  There is no built-in default: leave it out and amounts are plain numbers.

## 4. Build pages

Rules, in order of preference:

1. **Use a `@pongpakbn/ui` component** when one fits. Check `packages/ui/src/components` (or `packages/ui/README.md`) first.
2. **Compose components** for a project-specific piece (a summary card, a review row). Keep it in the project,
   styled with token utilities only.
3. **Missing in the system and needed by two projects?** Propose it here (issue or PR to `packages/ui`) instead of
   building it twice.

Never:

- hard-code a colour (`#fff`, `rgb()`, `text-gray-500`), a numeric `z-index` or `!important`;
- copy a component's source into the project or override its internals with deep selectors;
- use emoji; take icons from `@pongpakbn/icons`, illustrations from `@pongpakbn/illustrations`.

Enable `@pongpakbn/eslint-plugin` and `@pongpakbn/stylelint-config` as errors; they catch most of the list above.

## 5. Publish the manifest

The Workspace reads one public file from each project: `/wds-workspace.json`. The project writes it on every build.

1. Add a hand-written `wds-workspace.config.json` at the repo root: `id` (kebab-case, never reused), `name`,
   `description`, `icon` (a name from `@pongpakbn/icons`), `brand`, optional `accent` (1 to 6), `appUrl`, `pages`, and
   the optional `project` block (summary, getting started, notes, environments). See
   [11.5](../architecture/11-workspace-registry.md#115-manifest-published-by-the-project) and
   [11.14](../architecture/11-workspace-registry.md#1114-project-information-the-project-block).
2. Run `wds-manifest` from `@pongpakbn/workspace-kit` as `prebuild` (and `wds-check` in CI):

   ```json
   "prebuild": "wds-manifest",
   "check:workspace": "wds-check"
   ```

   It reads the **installed** `@pongpakbn/*` versions, `auth` status, design `compliance` summary, the commit, and the build time, so versions are never typed by hand. Make sure `/wds-workspace.json` is publicly reachable (never intercepted by auth middleware).
3. Add `.env.example` with variable **names** only. The script publishes the names, never values.

The file is public. Do not put secrets, private resource ids or personal data in the config. The hub rejects a manifest
that looks like it holds one, but that is a safety net, not permission.

## 6. Register in this repository

Open a PR here that adds `registry/projects/<id>.json`:

```json
{
  "$schema": "../schema/registration.schema.json",
  "id": "<id>",
  "status": "active",
  "manifestUrl": "https://<project>.vercel.app/wds-workspace.json",
  "repo": "https://github.com/Pongpakbn/<repo>",
  "registeredAt": "YYYY-MM-DD"
}
```

Deploy the project first: `npm run registry:check` (the PR gate) fetches the manifest and fails if it is missing or
invalid. After the merge, the nightly sync keeps the project's page current; nothing else to do.

A project may register before it uses the design system. Its manifest then has an empty `designSystem` and the
Workspace shows it as **Not adopted** until it moves over.

## 7. Sign in through the Workspace

Every project signs in with the Workspace account: one sign-in at the hub opens every project. Projects do not keep their
own login pages. Full design: [13 Workspace sign-in](../architecture/13-auth-sso.md).

1. Add an `auth` block to the registration from step 6. The client id is public; the secret never goes in git.

   ```json
   "auth": {
     "clientId": "<from the identity provider's OAuth apps>",
     "redirectUris": ["https://<project>.vercel.app/auth/callback"],
     "returnOrigins": ["https://<project>.vercel.app"]
   }
   ```

   A new registration without it fails `npm run registry:check`. Existing projects get a warning until the cut-off date in
   `registry/auth-policy.json`, then it fails too.
2. `npm install @pongpakbn/auth` and add `@import "@pongpakbn/auth/styles.css";` after `@pongpakbn/ui/styles.css`. Read the config with `readProjectAuthEnv(process.env, '<id>')` and `defineProjectAuth`, mount `createAuthRouteHandler(config)` at `src/app/auth/[...action]/route.ts` (or wire `createAuthRoutes(config)` at `/auth/login`, `/auth/callback`, `/auth/logout` and `/auth/token`), and call `authProxy` from `src/proxy.ts` (keeping `/wds-workspace.json` and `/api/health` public). Return 503 for `unavailable` / `misconfigured`, redirect for `redirect`, 403 for `deny`, and attach cookies with `applyAuthCookies`.
3. Put `AccountMenu` from `@pongpakbn/auth` in the app header. Remove any own login page (keep its route as a 308 to `/`).
4. Env var names in `.env.example`, values in Vercel: `WDS_AUTH_APP_URL`, `WDS_AUTH_HUB_URL`, `WDS_AUTH_ISSUER_URL`,
   `WDS_AUTH_CLIENT_ID`, `WDS_AUTH_CLIENT_SECRET` (server only).

**Redirect mismatch.** The redirect URIs in the registration must equal the ones on the identity provider's OAuth client
exactly. `registry:check` cannot see the provider, so a mismatch shows up as a provider error on the first sign-in.

## 8. Stay current

Add `.github/dependabot.yml` with the `design-system` group from
[11.16](../architecture/11-workspace-registry.md#1116-keeping-the-data-and-the-projects-current), so every `@pongpakbn/*`
release arrives as one PR. The Workspace home page marks a project **Behind** (minor or patch) or **Outdated** (major).

## Known problems

**`npm ci` fails on CI after an `npm install` on Windows.** CI stops with `npm ci can only install packages when your
package.json and package-lock.json are in sync` and `Missing: @emnapi/runtime ... from lock file`. npm on Windows drops
the top-level `node_modules/@emnapi/core` and `node_modules/@emnapi/runtime` entries (optional dependencies of the
wasm32 builds of Tailwind and others), and npm on Linux then refuses the lockfile. After installing on Windows:

1. Check the lockfile still has both entries: `grep -c '"node_modules/@emnapi/\(core\|runtime\)"' package-lock.json`
   should print `2`.
2. If not, copy the two entries back from the lockfile on the default branch (`git show origin/HEAD:package-lock.json`), keeping
   the keys sorted, and confirm with `npm ci --dry-run`.

The same `npm install` also removes anything installed with `--no-save` (for example `playwright-core` for a project's
verify script); install it again afterwards.

**CI gets `403` on one `@pongpakbn/*` package.** The repo has no Actions access to that package yet: see step 1.

## Checklist

```text
[ ] .npmrc points @pongpakbn at GitHub Packages; token only in ~/.npmrc and CI secrets
[ ] the repo has Read under Manage Actions access (not Codespaces) on every @pongpakbn/* package it installs
[ ] all @pongpakbn/* packages pinned to the same exact version
[ ] CSS imports in order, exactly one brand bundle
[ ] <html lang data-brand data-theme> set before first paint; WdsProvider (lang, currency) at the root
[ ] pages built from @pongpakbn/ui; no hard-coded colours, no emoji
[ ] @pongpakbn/eslint-plugin and @pongpakbn/stylelint-config enabled as errors
[ ] wds-workspace.config.json + prebuild manifest script; .env.example holds names only
[ ] project deployed, /wds-workspace.json reachable
[ ] registry/projects/<id>.json PR merged, with an auth block (Workspace sign-in)
[ ] @pongpakbn/auth routes and proxy wired; no own login page; AccountMenu in the header
[ ] dependabot.yml with the design-system group
[ ] after any npm install on Windows: the @emnapi lock entries are still there (Known problems)
```
