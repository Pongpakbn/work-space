# 11 — Workspace registry

Status: **first slice implemented** (23 Nov 2026): registrations, manifests, `registry:sync` / `registry:check`, and the
Projects page with design-system drift. Since 11.15 the Workspace UI is the standalone static site `apps/workspace`, not a
Storybook page. Storybook composition refs and the shared `workspace-kit` are still design only (see 11.13).

## 11.1 The idea in one paragraph

The Workspace is one front door to every project built on `@pongpakbn/*`. A project **joins** by adding one small
**registration** file to this repo. The project itself **owns** a **manifest** that it publishes next to its build
(name, icon, links, its Storybook, which `@pongpakbn/*` versions it uses). A sync step fetches every manifest,
validates it, keeps the last valid copy, and generates two things: the Storybook **composition refs** (every project's
Storybook appears in the hub sidebar) and a **Projects** page (one card per project with its design-system version drift).
Adding a project never needs a code change in the hub, only a reviewed registration file.

## 11.2 Goals and non-goals

Goals
- Register a project with one file and one PR; unregister without deleting history.
- The project, not the hub, is the source of truth for its own display data and versions.
- One Storybook entry point: design system stories plus each project's own stories and page compositions.
- See at a glance which project is behind on the design system.
- A failing or offline project never breaks the hub build.

Non-goals (for now)
- No SSO, user accounts, roles or audit log. One maintainer, public or personal deployments.
- No database or admin UI. Files in git are the registry; PR review is the approval step.
- No runtime backend. The Workspace UI is the static site `apps/workspace` (11.15); Storybook is a link from it.

## 11.3 Shape

```text
 project repo (each)                         workspace-design-system (hub)
 ┌───────────────────────────┐              ┌───────────────────────────────────────────┐
 │ package.json              │              │ registry/                                  │
 │  └ @pongpakbn/* deps      │   build      │  ├ schema/registration.schema.json         │
 │ wds-workspace.config.json ├──────┐       │  ├ schema/manifest.schema.json             │
 │ storybook (own stories)   │      │       │  ├ projects/<id>.json      (registration)  │
 └───────────────────────────┘      ▼       │  └ snapshot/<id>.json      (last valid)    │
                   deployed site:           │                                            │
                   /wds-workspace.json ◄────┤ tools/registry/sync.mjs                    │
                   /storybook/index.json    │   fetch → validate → snapshot → generate   │
                                            │          │                                 │
                                            │          ├► apps/workspace/data/           │
                                            │          │    projects.generated.json      │
                                            │          └► (later) storybook refs         │
                                            │ apps/workspace (the Workspace site)        │
                                            │   Projects + project pages ← the json      │
                                            └───────────────────────────────────────────┘
```

Two artifacts, split by ownership, the same way a platform separates "the catalog row" from "what the app says about itself":

| Artifact | Lives in | Owned by | Changes when |
|---|---|---|---|
| Registration | `registry/projects/<id>.json` in this repo | hub maintainer (PR review) | a project joins, moves URL, or changes status |
| Manifest | `https://<project>/wds-workspace.json`, generated at project build | the project | every project deploy |

## 11.4 Registration (in the hub)

Small and stable. Only what the hub needs to find and trust the project. Schema: `registry/schema/registration.schema.json`.

```json
{
  "$schema": "../schema/registration.schema.json",
  "id": "finance-dashboard",
  "status": "active",
  "manifestUrl": "https://finance.example.dev/wds-workspace.json",
  "repo": "https://github.com/<owner>/finance-dashboard",
  "registeredAt": "2026-11-23"
}
```

Rules
- `id` is the file name, kebab-case, unique, never reused. It becomes the Storybook ref key.
- `status`: `proposed` (validated, not shown) · `active` · `deprecated` (shown with a notice) · `retired` (hidden, file kept).
  Retire, never delete: links and history stay resolvable.
- The hub only fetches `manifestUrl` from a registration. It never follows URLs found inside a manifest for anything
  other than display links and the Storybook ref, and both must share the manifest's origin (11.6).

## 11.5 Manifest (published by the project)

Display data and facts about the project. Schema: `registry/schema/manifest.schema.json`.

```json
{
  "$schema": "https://<hub>/registry/schema/manifest.schema.json",
  "manifestVersion": 1,
  "id": "finance-dashboard",
  "name": "Finance Dashboard",
  "description": "Personal budgeting and spending reports.",
  "icon": "database",
  "brand": "default",
  "links": {
    "app": "https://finance.example.dev/",
    "storybook": "https://finance.example.dev/storybook/"
  },
  "designSystem": {
    "@pongpakbn/ui": "0.5.0",
    "@pongpakbn/themes": "0.5.0",
    "@pongpakbn/tokens": "0.5.0",
    "@pongpakbn/icons": "0.5.0"
  },
  "pages": [
    { "id": "overview", "title": "Overview", "path": "/" },
    { "id": "reports", "title": "Reports", "path": "/reports" }
  ],
  "builtAt": "2026-11-23T10:00:00Z",
  "commit": "a1b2c3d"
}
```

How the project produces it
- The project keeps a hand-written `wds-workspace.config.json` (id, name, description, icon, brand, pages).
- A build step (`npx wds-manifest`, a tiny bin shipped later in a `@pongpakbn/workspace-kit` package, or a copied
  20-line script until then) merges that config with facts it reads itself: the **installed** `@pongpakbn/*`
  versions from `node_modules/*/package.json` (not the ranges in package.json), the commit, and the build time.
  Versions are therefore never typed by hand and cannot go stale. A project that has not adopted the design system yet
  publishes an empty `designSystem` (`{}`); the Workspace lists it as **Not adopted** (11.7, 11.8).
- The file is served at the site root with `Access-Control-Allow-Origin` set to the hub origin (or `*`, it holds no secrets).

## 11.6 Validation (fail closed, keep last good)

`tools/registry/sync.mjs` checks each manifest as a whole; any failure rejects the whole manifest and keeps the previous
snapshot. Checks, beyond the JSON Schema:

| Check | Why |
|---|---|
| `manifest.id` equals the registration `id` | a project cannot impersonate another |
| `links.*` use `https:` (or `http://localhost` in dev mode) and share the origin of `manifestUrl` | the hub only links where the registration points |
| `links.storybook` serves `index.json` (Storybook 7+ refs need it) | a broken ref would break the hub sidebar |
| `icon` exists in `@pongpakbn/icons` | icons only, no emoji, no arbitrary image URLs |
| `brand` exists in `packages/brands/*` | cards render in the project's own brand |
| `pages` ≤ 30, paths start with `/`, ids unique | keeps search and cards bounded |
| `manifestVersion` is one the hub knows | schema evolution is explicit |
| response ≤ 64 KB, timeout 10 s | a slow project cannot stall the build |

Snapshot record (`registry/snapshot/<id>.json`, committed):

```json
{ "manifest": { "…": "last valid manifest" },
  "lastSuccessAt": "2026-11-23T10:05:00Z", "lastAttemptAt": "2026-11-23T10:05:00Z", "lastError": null }
```

A project with no valid snapshot yet is skipped with a warning; it never fails the hub build. `registry:check`
(the PR gate) is stricter: a **new or changed** registration must fetch and validate successfully.

## 11.7 What the hub generates

1. **Storybook composition refs.** `refs.generated.json` maps each `active`/`deprecated` id to
   `{ title: name, url: links.storybook }`. `main.ts` reads it:

   ```ts
   import refs from './refs.generated.json' with { type: 'json' };
   const config: StorybookConfig = { /* … */ refs };
   ```

   The sidebar then shows: this repo's Foundations, Components, Patterns, then one section per project.

2. **Projects page** (the home page of `apps/workspace`, 11.15). One card per
   project built with `@pongpakbn/ui` (`Card`, `Badge`, icon from `@pongpakbn/icons`): name, description, links to app,
   Storybook and repo, status, last sync time, and **design-system drift** per package:

   | Installed vs current | Badge |
   |---|---|
   | same minor | Current |
   | behind by minor or patch | Behind (warning) |
   | behind by major | Outdated (danger) |
   | ahead / unknown | Unknown (neutral) |
   | no `@pongpakbn/*` package installed | Not adopted (neutral) |

   "Current" means the version of that package in this monorepo's `packages/*/package.json`.

3. **Search entries.** `pages` from every manifest are exposed on the Projects page so "where is the reports screen"
   is one search away. (Storybook's own search covers the stories.)

## 11.8 The contract for a project (integration guideline)

A project may register when it:
1. Uses `@pongpakbn/ui` and `@pongpakbn/themes` from the registry, never copied or forked styles.
2. Passes the shared lint rules (`@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`).
3. Has its own Storybook for project-level components, patterns and full-page compositions, deployed at a public URL
   with CORS open for the hub. It should use the same preview setup as the hub (brand × mode toolbar) so stories look
   identical in both places; ship that setup as a shared preset (`@pongpakbn/storybook-preset`) once a second project
   needs it, instead of copying `.storybook/preview.tsx`.
4. Publishes `wds-workspace.json` on every deploy (11.5).
5. Uses icons from `@pongpakbn/icons`, never emoji.

A project may join before it meets 1, 2 and 5, so the hub can track it while it moves over: its manifest publishes an
empty `designSystem` and the Workspace shows **Not adopted** instead of a version badge. Point 4 (the manifest) is always
required.

The step-by-step version is [Joining the Workspace](../guides/joining-the-workspace.md).

## 11.9 Flows

Join
1. Project adds `wds-workspace.config.json` and the manifest build step, deploys.
2. PR to this repo adds `registry/projects/<id>.json` with `status: "proposed"`.
3. CI runs `npm run registry:check`: schema, fetch, all 11.6 checks, Storybook `index.json` reachable.
4. Merge, then flip to `active` (or merge as `active` directly once the checks are trusted).

Keep fresh
- `npm run registry:sync` runs before `storybook:build` and nightly in `.github/workflows/registry-sync.yml`, which commits
  to `main` only when something real changed (11.16).
- Nothing is pushed from projects to the hub; the hub pulls. (A deploy webhook can trigger the sync later.)

Leave
- Set `status: "retired"`. The ref and card disappear; the file and snapshot stay.

## 11.10 Scripts and files to add

| Path | Purpose |
|---|---|
| `registry/schema/*.schema.json` | the two schemas (added with this design) |
| `registry/projects/` | one registration per project |
| `registry/snapshot/` | last valid manifest per project (committed) |
| `tools/registry/sync.mjs` | fetch, validate, snapshot, generate (`--check` for PRs, `--offline` uses snapshots only) |
| `apps/workspace/` | the Workspace site: Projects page and one page per project (11.15) |
| root `package.json` | `registry:check`, `registry:sync`, `registry:test`, `workspace:dev`, `workspace:build` |

Validation needs a JSON Schema validator; add `ajv` (+ `ajv-formats`) as a root devDependency, the only new dependency.

## 11.11 Growth path (only when needed)

| Trigger | Step |
|---|---|
| A third or fourth project, copying preview setup | publish `@pongpakbn/storybook-preset` and `@pongpakbn/workspace-kit` (manifest bin) |
| Want launcher features (sign-in, per-user views) | extend `apps/workspace`; it already renders the same generated JSON |
| Other people register projects | move registrations to a database with an admin page; PR review becomes an approval step there |
| Shared login across projects | an OIDC provider; the registration gains `clientId` and redirect URIs |
| Manifest updates must show instantly | project deploy calls a hub webhook that runs the sync |

Each step reuses the same two artifacts; only where the registration is stored and who approves it changes.

## 11.12 Open decisions

1. Where the hub and project Storybooks are deployed (GitHub Pages, Vercel, other). It sets the origins in 11.6. The Workspace site
   itself is decided: https://wds-workspace.vercel.app (11.15).
2. Which two projects register first, and whether each already has a Storybook.
3. Whether the hub stays inside this repo (recommended now: no new repo, it reuses the existing Storybook) or moves to its
   own `wds-workspace` repo when the growth path calls for a launcher app.

## 11.13 Implementation status (first slice)

Built
- `registry/projects/vaultessed.json` and `riphsa.json`, both `active` since their manifests went live on 23 Nov 2026
  (they started as `proposed`), with a committed snapshot each.
- `tools/registry/sync.mjs` and `lib.mjs`: fetch (10 s, 64 KB, no redirects), JSON Schema (Ajv 8, draft 2020-12), the
  11.6 cross-checks, snapshot per project, and `projects.generated.json`. Modes: default, `--offline`, `--check`, `--dev`.
  Tests: `npm run registry:test` (part of `packages:test`).
- `apps/workspace/` (11.15): the Projects page and one page per project, with tests (jsdom and axe) on sample data that
  exercises every drift state.
- Each project generates its own manifest at build from a hand-written `wds-workspace.config.json` plus the installed
  `@pongpakbn/*` versions (a copied script, as 11.5 allows until a `workspace-kit` exists).

Not built yet
- Storybook composition refs and the `links.storybook` `index.json` check beyond a plain fetch: neither project has a
  Storybook, so `refs.generated.json` is not generated.
- CI `registry:check`: it fetches live sites, so a project that is down would fail an unrelated hub PR. Still open.
  (The nightly sync job is built, see 11.16.)
- Search entries beyond the page list on each card.

Decisions taken
- Drift states: **Current** = the same version; **Behind** = same major, lower minor or patch; **Outdated** = lower
  major; **Unknown** = ahead of this repository, unparsable, or a package not published here. A project's badge is its
  worst package. (This replaces the ambiguous "same minor" wording in 11.7.)
- Hub stays in this repository (11.12 item 3). First two projects: vaultessed and riphsa, both on Vercel, neither with
  a Storybook yet (11.12 items 1 and 2).
- A `proposed` registration is validated but hidden; a failed fetch only warns in a normal sync, and fails
  `registry:check` only for an active or deprecated registration, or one added or changed in the branch.

## 11.14 Project information (the `project` block)

Each project page in the Workspace (`/projects/<id>/` in `apps/workspace`) shows what a maintainer needs to start on a
project and keep it running. It is read-only; nothing is edited or stored in the hub. The data is the optional `project`
block of the manifest (manifestVersion stays 1, the block is additive; a manifest without it still validates and the page
says so).

| Field | Source | Notes |
|---|---|---|
| `lang` | hand-written | language of the prose in the block (BCP 47, e.g. `th`); the Workspace marks that text with it so screen readers and browsers treat it correctly; default `en` |
| `summary` | hand-written in `wds-workspace.config.json` | what the project does and who uses it, at most 400 characters |
| `gettingStarted[]` | hand-written | the first steps on a new machine, at most 12 |
| `environments[]` | hand-written | name, host, optional https URL, note: where it runs, never an identifier of a private resource |
| `notes[]` | hand-written | "know before you touch it": traps and rules that are not obvious from the code. Each has an optional `level`: `warning` (can lose data or break production if ignored; shown as an alert) or `info` (the default; shown as a calm list). Keep warnings for what is really dangerous |
| `stack[]` | build script | declared versions of next, react, tailwindcss, typescript and the node engine, read from `package.json` |
| `commands[]` | build script | an allowlist of `package.json` scripts (name and command) |
| `envVars[]` | build script | **names** parsed from `.env.example`; an optional note per name comes from the config's `envNotes` |
| `docs[]` | build script plus config | README, AGENTS, CLAUDE, DEPLOY, DESIGN, ARCHITECTURE_RULES, handoff and `docs/*.md` and `docs/deployments/*.md` that exist, plus extra paths from the config; the hub links them to the repository's default branch |

Outside the block, the manifest may carry `accent` (1 to 6): the project's tile colour, one of the six categorical chart tokens. Without it the Workspace derives one from the id. On the page, Getting started comes before the notes, because someone new needs the steps first.

The manifest is a public file, so the block carries names and prose only. `sync.mjs` rejects the whole manifest (and keeps the
last good snapshot) when a string in the block looks like a JWT, an `sk-` or Google or Supabase or GitHub or Slack key, a URL
with credentials, a database connection string, a long hex string or a Supabase project host; when an env var name is not
`UPPER_SNAKE_CASE`; when a doc path is not a plain relative path inside the repository; or when an environment URL is not
https. These checks are a safety net, not a substitute for judgement: do not write values, ids of private resources or
personal data into the config.

Pages are built from the data: `sync.mjs` writes `apps/workspace/data/projects.generated.json`, and the site builds one page per
shown project (a retired or hidden project has no page). The home page links to each one.

## 11.15 The Workspace is a standalone site (revision of 11.2, 11.7 and 11.10)

The Workspace UI is not a Storybook page. It is its own small web app, `apps/workspace` (package `@pongpakbn/workspace`),
built with Next.js as a **static export** (`output: 'export'`): no server, no database, no sign-in. Storybook stays what it is,
the design system's component and pattern documentation, served by the same site at `/storybook/` and linked from the
Workspace rail and header. `workspace:build` builds it into `public/storybook/` before `next build` (revised by 13.12: the hub now has a server for the auth routes, so there is no `out/`); a production build
links there by default (override with `NEXT_PUBLIC_STORYBOOK_URL`). In `workspace:dev` the link is hidden unless that
variable is set.

The frame follows the shape of a product workspace, in our own style (design-system components and tokens only):

- **Left rail** (a drawer on phones, collapsible to icons on desktop): Home, a **Design system** group (Tokens, and Storybook when
  there is a Storybook to link to) and every project, each with its icon on a tile in an
  accent colour. The accent is one of the six categorical chart tokens: the slot the project chose, or one derived from its id
  (never stored), so it follows the brand and the light or dark mode.
- **Header**: search (Ctrl or Cmd + K), the Storybook link when configured, a brand switcher (all four brands are loaded, the default is the coloured `default` brand so the accents show) and the light/dark toggle.
- **Search**: client-side over the registry data: projects, their pages, commands, env var names, notes and docs, grouped in a
  fixed order. It opens a project section (`#commands`, `#environment-variables`, ...) or, for an app page or a repository file,
  the link outside the Workspace.

| Route | Shows |
|---|---|
| `/` | totals by design-system state, then every shown project as a tile (or a dense table with the Tiles / List switch) |
| `/projects/<id>/` | the project page: a header, then two tabs, **Status** (default) and **Maintain** (see below) |
| `/tokens/` | every design token for the chosen brand and mode (see below) |

**Project page tabs.** *Status* answers "is it OK?": a Reachability card, a Last deploy card (the time and commit in the
manifest the project built on that deploy) and a Design system card, then the version table and the pages. *Maintain* is the
project block of 11.14: getting started, know-before-you-touch notes, commands, stack, environments, env var names and docs.
Each tab has its own "On this page" menu that lists only the sections it has. A link to a section (`#commands` from the search, a
menu link, a pasted URL) opens the tab that holds it and scrolls there.

*Reachability* is recorded by `registry:sync` when it fetches the manifest: the HTTP status and how long the answer took. Any
answer below 500 counts as reachable (the site is up even if the manifest is missing); a timeout, a network error or a 5xx does
not. It is stored in the snapshot as `lastCheck` and shown as "reachable at the last check" with the date, never as "up now":
the Workspace is not a live monitor until the sync runs on a schedule. The home page shows the same state on every tile and a
"Reachable 2/2" total.

**Tokens page.** Read-only, built from what the token package already produces: `scripts/build-data.mjs` (run by `predev` and
`prebuild`) reads `packages/tokens/dist/json/<brand>.<mode>.json` (every resolved token per theme) and
`tools/token-lint/out/contrast-matrix.md` (the linter's contrast results) into the git-ignored `data/tokens.generated.json`.
Nothing is typed by hand, so the page cannot disagree with the tokens. It shows colour swatches grouped by role, every typography
style at its real size (with Thai), space and size bars at their real width, radius and elevation specimens, motion values, a
contrast table for the chosen theme (failing pairs first, then the tightest margins) and a table of the remaining component
tokens. Brand, mode and a name filter apply to all sections; every token lands in exactly one section. Without the contrast
report (`npm run tokens:lint` not run) the page says so. `workspace:dev` and `workspace:build` run `tokens:lint` first.
To change a token, change its source in `packages/tokens`; nothing here edits it.

- Data: `registry:sync` writes `apps/workspace/data/projects.generated.json` (committed), so the site builds offline and a
  failing project never breaks the build. `generateStaticParams` builds one page per shown project; any other id is a 404.
- Scripts: `npm run workspace:dev` (port 4320) and `npm run workspace:build` (output in `apps/workspace/.next/`; the Storybook build lands in `apps/workspace/public/storybook/`, git-ignored).
- Tests: `apps/workspace/test` (vitest, jsdom, axe) run in `packages:test`. Contrast is enforced at the token level and in
  Storybook, as for the other packages.
- Not here: editing, creating or approving anything. Changing a project means changing its repository (the manifest follows
  from the next deploy) or its registration file in this repository.
- Deployed at **https://wds-workspace.vercel.app** (Vercel project `wds-workspace`, Root Directory `apps/workspace`, settings in
  `apps/workspace/vercel.json`). Every push to `main` redeploys it, including the nightly `chore(registry): sync project manifests`
  commit, so the site follows the registry without a manual step. On the Hobby plan the production URL is public; it shows only what
  the projects already publish in their public `wds-workspace.json`.
- Storybook ships inside the same deploy at **https://wds-workspace.vercel.app/storybook/**: one Vercel project, no
  extra settings. It adds about 14 MB of static files and a minute or two to the build; Workspace pages do not load any of
  it until someone opens Storybook.

## 11.16 Keeping the data and the projects current

Two jobs close the loop the Projects page only shows: one keeps the Workspace data fresh, the other moves a project that is
behind back to current.

**Nightly sync** (`.github/workflows/registry-sync.yml`, 02:00 Asia/Bangkok, or by hand from the Actions tab). It runs
`registry:sync` on `main`, then `registry:changed` (`tools/registry/changed.mjs`) to list the files that changed in a way worth
keeping, and commits those to `main` as `chore(registry): sync project manifests`.

| Counts as a change | Does not |
|---|---|
| a new or different manifest (the project deployed: `builtAt`, `commit`, versions, the project block) | `lastAttemptAt`, `lastSuccessAt` |
| `lastError` appears, changes or clears | `lastCheck.at` and `lastCheck.ms` (and `health.at`, `health.ms` in the Projects file) |
| `lastCheck.reachable` or `lastCheck.status` changes | |

So the committed check time is the time of the last recorded change, not of the last run; the Actions history shows every run.
A failing project never fails the job. The push uses `GITHUB_TOKEN`, which does not start CI or Release.

**Dependency updates: Dependabot.** Each project keeps itself current with GitHub's own Dependabot, chosen over the
Mend-hosted Renovate app so no third party gets access to the repositories. A project adds `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
      day: monday
      time: "09:00"
      timezone: Asia/Bangkok
    cooldown:
      default-days: 3
      exclude:
        - "@pongpakbn/*"
    groups:
      design-system:
        patterns:
          - "@pongpakbn/*"
      production-non-major:
        dependency-type: production
        update-types: [minor, patch]
        exclude-patterns:
          - "@pongpakbn/*"
      development-non-major:
        dependency-type: development
        update-types: [minor, patch]
        exclude-patterns:
          - "@pongpakbn/*"
    open-pull-requests-limit: 10
    labels: [dependencies]
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
      day: monday
      time: "09:00"
      timezone: Asia/Bangkok
    groups:
      github-actions:
        patterns: ["*"]
    labels: [dependencies]
```

| Update | PR |
|---|---|
| any `@pongpakbn/*` package | one grouped `design-system` PR on Monday, no release-age wait (our own releases) |
| production dependencies, minor or patch | one grouped PR on Monday, once a release is 3 days old |
| development dependencies, minor or patch | one grouped PR on Monday, once a release is 3 days old |
| any major | one PR per package |
| GitHub Actions | one grouped PR on Monday |
| security fix (needs Dependabot alerts on) | at once, outside the schedule |

Nothing merges itself: a push to a project's default branch deploys to production, so a person merges after checking the
Vercel preview. (Dependabot has no automerge, and GitHub's auto-merge needs branch protection, which private repositories on
the free plan do not have.)

Access to `@pongpakbn/*`: Dependabot reads GitHub Packages with its own `GITHUB_TOKEN` when the package grants the repository
Manage Actions access (Read), the same grant CI uses, so no personal token is stored. If Dependabot ever reports it cannot
reach `npm.pkg.github.com`, store a classic token with only `read:packages` as a **Dependabot** secret
(Settings, Secrets and variables, Dependabot) named `GH_PACKAGES_TOKEN`, and add to `dependabot.yml`:

```yaml
registries:
  npm-github:
    type: npm-registry
    url: https://npm.pkg.github.com
    token: ${{secrets.GH_PACKAGES_TOKEN}}
```

with `registries: [npm-github]` on the npm entry. Never put a token value in a repository file.

`renovate/` holds Renovate presets from an earlier plan (shared config through `local>Pongpakbn/work-space//renovate/project`).
They are not in use; they stay as a starting point if the projects ever move to Renovate.

**Moving a project off vendored tarballs** (done for vaultessed and riphsa). A project that installs `@pongpakbn/*` from
`file:vendor/*.tgz` gets no update PRs, because update tools skip `file:` dependencies. To switch to the registry:

1. Depend on versions (`"@pongpakbn/ui": "0.6.0"`), delete `vendor/`, keep the committed `.npmrc` that maps `@pongpakbn` to
   GitHub Packages.
2. CI and Dependabot: add the project repository under Manage Actions access (Read) on every `@pongpakbn/*` package it
   installs. Vercel: an `NPM_RC` environment variable holding a whole `.npmrc` with a `read:packages` token, one for
   Production and one for Preview; Vercel ignores `NODE_AUTH_TOKEN`. Both are in the README, steps 4 and 5.
