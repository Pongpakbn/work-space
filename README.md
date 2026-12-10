# Workspace Design System — Architecture

Architecture for one shared, multi-brand design system serving many products. It covers Thai and English, light and dark, mobile-first web, and a path to native. This is the **architecture**, not a component library: it has contracts, token model, theming, governance and roadmap, plus a small set of real, validated DTCG token files and a working token validator that prove the model.

What is left to do: see [BACKLOG.md](BACKLOG.md).

Starting a new project on the Workspace Hub (Login + Design + F/E & B/E standards):
- Step-by-step order: [New Project Playbook](docs/guides/new-project-playbook.md)
- Detailed setup & registry contract: [Joining the Workspace](docs/guides/joining-the-workspace.md)
- Engineering standards (F/E, B/E, API versioning, naming): [14 App Architecture Standards](docs/architecture/14-app-architecture-standards.md)

## Read in this order

| # | Document | What's in it |
|---|---|---|
| 01 | [Executive overview](docs/architecture/01-overview.md) | Architecture, 3 diagrams, 14 ADRs, risks and mitigations |
| 02 | [Repository structure](docs/architecture/02-repository-structure.md) | Full monorepo tree, ownership table, CODEOWNERS, ADR template |
| 03 | [Token architecture](docs/architecture/03-token-architecture.md) | Primitive, semantic and component layers, naming convention, DTCG conventions, example files |
| 04 | [Theming](docs/architecture/04-theming.md) | Brand × mode × density × contrast, generated CSS, Tailwind v4, no-flash, reduced motion, high contrast, contrast CI |
| 05 | [Component contracts](docs/architecture/05-component-contracts.md) | Base contract and 32 component contracts |
| 06 | [Accessibility](docs/architecture/06-accessibility.md) | WCAG 2.1 AA baseline, rules, ARIA map, testing strategy, manual QA checklist |
| 07 | [Localization](docs/architecture/07-localization.md) | Thai typography, fonts, `Intl` formatting with real outputs, Buddhist calendar, keys, tone |
| 08 | [Governance](docs/architecture/08-governance.md) | Roles, review matrix, SemVer, deprecation, release, anti-bypass guard rails |
| 09 | [Build & DX](docs/architecture/09-build-and-dx.md) | Style Dictionary, CSS/Tailwind/TS generation, validation, visual and a11y tests, publishing, Storybook, Figma |
| 10 | [Roadmap](docs/architecture/10-roadmap.md) | 4 phases with acceptance criteria, effort, risks, plus brand and product onboarding checklists |
| 11 | [Workspace registry](docs/architecture/11-workspace-registry.md) | Two-artifact registry contract, nightly sync, drift, and Workspace portal |
| 12 | [Illustrations](docs/architecture/12-illustrations.md) | Hand-drawn illustration pipeline and `WakingCatIllustration` |
| 13 | [Auth & SSO](docs/architecture/13-auth-sso.md) | Central Workspace Login (OIDC/PKCE, `@pongpakbn/auth`, Hub routes, and security) |
| 14 | [App architecture standards](docs/architecture/14-app-architecture-standards.md) | Unified F/E & B/E layers, `/api/v1/` versioning, naming conventions, DB/RLS, and DX tooling |

## Working artifacts

```text
packages/tokens/src/primitives/*.tokens.json      L1 core primitives (color, typography, spacing, shape, system)
packages/tokens/src/semantic/*.tokens.json        L2 base, light, dark, locale-th + density-compact and contrast-more overlays
packages/tokens/src/components/*.tokens.json     L3 button, dialog, card, badge, control, nav, table
packages/tokens/build/cascade.mjs                 shared source order + layer rules (lint and build)
packages/tokens/build/build.mjs                   Style Dictionary 5 build → dist/{css,tailwind,ts,json,native}
packages/tokens/build/check-dist.mjs              verifies dist incl. real tsc + Tailwind v4 compile
packages/brands/{default,brand-a,brand-b,mono}/tokens  brand slot files + theme mappings (mono = black-and-white)
packages/icons                                    @pongpakbn/icons: 89 original line icons, linted SVG source → React components (6 tests)
packages/illustrations                            @pongpakbn/illustrations: 11 hand-drawn illustrations (Notionaly style), traced to currentColor SVG → React components, for EmptyState/ErrorState's illustration slot (4 tests)
packages/cat-avatars                              @pongpakbn/cat-avatars: eight color cat profile avatars, shared React 19 component, optimized transparent WebP assets and asset-copy CLI
packages/themes                                   @pongpakbn/themes: ThemeProvider, useTheme, ThemeScope, no-flash ThemeScript, server cookie reader (10 tests)
packages/ui                                       @pongpakbn/ui v0.1: all 32 contract components (+ Stepper, layout primitives) on Radix/TanStack/Recharts, token-only styling, 101 tests (keyboard, ARIA, timing, axe)
packages/fonts                                    @pongpakbn/fonts: self-hosted fonts split by script with unicode-range
packages/eslint-plugin                            @pongpakbn/eslint-plugin: 6 rules that keep product code on the tokens (51 tests)
packages/stylelint-config                         @pongpakbn/stylelint-config: no hard-coded colors, !important or numeric z-index (8 tests)
tools/visual                                      screenshot visual regression runner (baselines made on Linux CI)
.github/workflows                                 ci.yml, visual.yml, release.yml (Changesets → GitHub Packages)
turbo.json, .changeset/                           Turborepo task cache; fixed-version Changesets group
apps/example                                      Next.js 16 sample product app using @pongpakbn/tokens + @pongpakbn/ui
apps/storybook                                    Storybook 10: guides, foundations, component docs, 9 patterns, theme/language toolbar, All-themes view; every story runs as a browser test (play + axe) in 4 brands × 2 modes × 2 languages
tools/token-lint/validate.mjs                     zero-dependency validator
tools/token-lint/contrast-pairs.json              98 fg/bg pairs in every theme, plus the stricter contrast-more set
tools/token-lint/vocabulary.json                  allowed token-name words (naming drift fails lint)
tools/token-lint/out/                             generated contrast matrix + resolved colors
```

Validate only (no install needed):

```bash
node tools/token-lint/validate.mjs
```

Build every package in dependency order (tokens → icons → themes → ui) and run their tests:

```bash
npm run packages:build
```

```bash
npm run packages:test
```

Token pipeline only (lint → Style Dictionary build → dist checks):

```bash
npm install
```

```bash
npm run tokens
```

The build emits 324 CSS variables across 8 complete theme blocks, with 0 primitives, plus `[data-density="compact"]` and `[data-contrast="more"]` overlays and a `theme-compat.css` for migrating existing pages. An app's token CSS (base + one brand + Thai) is 3.9 KB gzipped. Tailwind's default palette and scales don't compile against the generated theme. Details: [09 Build & DX](docs/architecture/09-build-and-dx.md).

Sample Next.js product app using the tokens (theme switching, Thai/English, accessible form). See [apps/example](apps/example/README.md):

```bash
npm run example:dev
```

Then open http://localhost:4310.

Storybook (docs + theme matrix) on http://localhost:6006, and its browser test suite:

```bash
npm run storybook
```

```bash
npm run storybook:test
```

Current result: 4 brands × 2 modes = 8 themes, 266 primitive / 185 semantic / 40 component tokens per theme, **784 contrast checks plus 120 contrast-more checks, 0 failing**. Negative tests confirm it catches contrast failures (removing Brand A's light override fails at 3.74:1) and layer violations (a component token referencing a primitive).

## Using the packages in a product

The packages are published **privately** to GitHub Packages under the `@pongpakbn` scope (the scope must equal the GitHub owner). Every product needs a read token once, and the scope pointed at the registry.

**1. Create a token** (GitHub → Settings → Developer settings → Tokens (classic)) with only `read:packages`. Keep it out of chat, issues and git.

**2. Local machine:** add it to `~/.npmrc` (user level, never committed):

```ini
//npm.pkg.github.com/:_authToken=<your token>
```

**3. In the product repo**, commit an `.npmrc` that only names the registry (no token):

```ini
@pongpakbn:registry=https://npm.pkg.github.com
```

Then `npm install @pongpakbn/tokens @pongpakbn/ui @pongpakbn/icons @pongpakbn/themes @pongpakbn/fonts` (and `@pongpakbn/illustrations` for illustrated empty and error states) (the packages are versioned together). Peer requirements: React 19 and Tailwind CSS v4.

For the eight shared cat profiles, add `@pongpakbn/cat-avatars` and run
`npx cat-avatars-copy --to public/cat-avatars` before building the app. The component itself needs React 19 and no
Tailwind or Workspace runtime. Usage and stable cat IDs: [Cat avatars](packages/cat-avatars/README.md).

**4. CI (GitHub Actions):** no personal token needed. On each package's settings page (`https://github.com/users/Pongpakbn/packages/npm/<name>/settings`, for tokens, ui, icons, fonts and themes if used), add the product repository under **Manage Actions access** with the Read role. Then the workflow's own `GITHUB_TOKEN` can install them:

```yaml
permissions:
  contents: read
  packages: read
# ...
- uses: actions/setup-node@v4
  with:
    node-version: 22
    cache: npm
    registry-url: https://npm.pkg.github.com
    scope: "@pongpakbn"
- run: npm ci
  env:
    NODE_AUTH_TOKEN: ${{ secrets.GH_PACKAGES_TOKEN || secrets.GITHUB_TOKEN }}
```

Without Actions access on **every** `@pongpakbn/*` package the project installs, `npm ci` fails with `403 permission_denied: read_package` on the missing one. A repository secret `GH_PACKAGES_TOKEN` holding a `read:packages` token works instead.

**5. Vercel:** Vercel does not read `NODE_AUTH_TOKEN`. Add an environment variable **`NPM_RC`** (Production and Preview) whose value is a whole `.npmrc`; Vercel writes it before `npm install`:

```ini
registry=https://registry.npmjs.org
@pongpakbn:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=<a token with read:packages>
```

Then redeploy (a variable applies only to deployments created after it). Without it the build fails at `npm install` with `401 Unauthorized`. Keep the token out of the repository: the committed `.npmrc` only names the registry.

**6. Wire the styles** (Tailwind v4, in the app's global CSS, in this order) and mark `<html>` with the brand and mode:

```css
@import "tailwindcss";
@import "@pongpakbn/tokens/css/base.css";
@import "@pongpakbn/tokens/css/<brand>.css";          /* default | brand-a | brand-b | mono */
@import "@pongpakbn/tokens/css/locale-th.css";
@import "@pongpakbn/tokens/tailwind/theme.css";        /* strict: only token utilities. Use theme-compat.css to migrate an app that still uses p-4 / bg-blue-600 */
@import "@pongpakbn/ui/styles.css";
@import "@pongpakbn/fonts/styles.css";
```

```html
<html data-brand="mono" data-theme="light">  <!-- data-theme="dark" for dark; add data-density / data-contrast overlays as needed -->
```

**7. Merge class names with the design system's `cn`.** Import `cn` from `@pongpakbn/ui` instead of writing `twMerge(clsx(...))` with stock `tailwind-merge` (the shadcn default). Stock `tailwind-merge` can't tell `text-caption` (a size) from `text-text-secondary` (a colour) and silently drops the first, so text falls back to 16px with no error. If you need `clsx` inputs: `export const cn = (...i: ClassValue[]) => wdsCn(clsx(i))` with `import { cn as wdsCn } from '@pongpakbn/ui'`. Details: [packages/ui/README.md](packages/ui/README.md#why-cn-is-token-aware).

`@pongpakbn/themes` provides `ThemeProvider` and a no-flash `ThemeScript` if the product switches mode at runtime. Packages stay private; to make a package public later, change its `publishConfig.access`.

## Assumptions

| # | Assumption | Default chosen |
|---|---|---|
| A1 | Framework versions | React 19, TypeScript 5.x, **Tailwind CSS v4** (CSS-first `@theme`), shadcn/ui on **Radix**, Storybook 9+, Style Dictionary v4+ in DTCG mode |
| A2 | Monorepo tooling | npm workspaces, Turborepo, Changesets, GitHub Actions, GitHub Packages |
| A3 | Names | Package scope `@pongpakbn/*`, CSS variable prefix `--wds-` |
| A4 | Brand per app | Each product app runs **one** brand, set server-side. Runtime switching is supported for Storybook and nested scopes. |
| A5 | Locales | `th-TH` primary, `en` secondary with en-GB conventions. Display timezone Asia/Bangkok. Thai dates in Buddhist era by default (display only). |
| A6 | Browser support | Last 2 versions of evergreen browsers, iOS Safari 16.4+, Android Chrome 2 latest (needed for `@layer`, `:focus-visible`, `forced-colors`, `text-wrap`) |
| A7 | Native | Tokens shared now (JSON/Swift/Compose outputs). Native components implement the same contracts later. |
| A8 | Figma | Figma Variables via REST needs an Enterprise plan. Tokens Studio is the fallback for design-side edits. |
| A9 | DTCG value format | Hex strings and `"0.25rem"` dimension strings (widest tooling support). Migrate to the 2025 stable spec object formats once Style Dictionary and Figma sync support them end to end. |
| A10 | Team | ~1 owner, 1–2 designers, 3 UI engineers, a part-time a11y champion |
