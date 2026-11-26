# 09 — Build pipeline and developer experience

## 9.1 Pipeline overview

The token pipeline in this section is **implemented**: `packages/tokens/build/` (Style Dictionary 5.8, DTCG mode). Run it from the repo root:

```bash
npm install
```

```bash
npm run tokens
```

`npm run tokens` runs token-lint, then the build, then the dist checks. Current output:

```text
token-lint: 4 brands × 2 modes = 8 themes · contrast: 672 checks, 0 failing        ✔
@pongpakbn/tokens: built 4 brands × 2 modes from 211 public tokens
  brand-variable tokens: 10   locale-th overrides: 17
info  Tailwind: 24 token utilities compile; 17 default utilities blocked by the theme reset
info  Tailwind: still compiles without a theme (must be caught by @pongpakbn/eslint-plugin): bg-[#123456] p-[13px] z-50 duration-300 opacity-50 border-2
✔ dist OK — 279 CSS variables, 0 primitives, 0 dangling var(), 8 complete theme blocks, TS + Tailwind verified
```

```text
 *.tokens.json ─► token-lint ─► build.mjs ──────────────────────────────────► check-dist.mjs
   (source)       refs, layers,  │ for each brand × mode cell:                 outputs exist, no primitives,
                  slots, modes,  │   Style Dictionary: parse, merge, resolve,  no dangling var(), complete
                  contrast       │   transform (color, font, shadow, easing)   theme blocks, value spot checks,
        ▲                        │ WDS formats assemble cells into:            tsc on generated .d.ts,
        │                        ├─ dist/css/       base, <brand>, locale-th,  real Tailwind v4 compile
   cascade.mjs ◄─────────────────┤                  all-brands                 (allowed vs blocked utilities)
   (shared source order          ├─ dist/tailwind/  theme.css
    + layer rules)               ├─ dist/ts/        index.js, index.d.ts
                                 ├─ dist/json/      <brand>.<mode>.json (flat, resolved)
                                 └─ dist/native/    <brand>.<mode>.json (px numbers),
                                                    compose/*.kt, ios/*.swift (SD built-in formats)
        later: themes:build ─► icons:build ─► ui:build ─► typecheck ─ lint ─ unit ─ storybook ─ a11y ─ visual ─ publish
```

| File | Role |
|---|---|
| [`build/cascade.mjs`](../../packages/tokens/build/cascade.mjs) | **Single definition** of source order, layer assignment, and structural rules. Imported by both token-lint and the build, so they can't disagree. Zero dependencies. |
| [`build/build.mjs`](../../packages/tokens/build/build.mjs) | Runs Style Dictionary per cell and writes every output. |
| [`build/check-dist.mjs`](../../packages/tokens/build/check-dist.mjs) | Verifies the output, including a real `tsc` run and a real Tailwind CLI compile. |
| [`tools/token-lint/validate.mjs`](../../tools/token-lint/validate.mjs) | Source validation + contrast matrix (runs before the build). |

## 9.2 How the build uses Style Dictionary

Style Dictionary does what it's good at: parsing DTCG, merging sources in cascade order, resolving references, value transforms, and native formats. The WDS formats do the parts it has no built-in concept of: assembling six cells into per-brand files, deciding which tokens are brand-variable, and emitting `var()` aliases.

```js
// packages/tokens/build/build.mjs (excerpt)
const sd = new StyleDictionary({
  usesDtcg: true,
  source: sourcesFor(brand, mode, opts).map((s) => s.file),   // ordered cascade from cascade.mjs
  log: { verbosity: 'silent', warnings: 'disabled', errors: { brokenReferences: 'throw' } },
  platforms: {
    css: { prefix: 'wds', transforms: ['name/kebab', 'color/css', 'fontFamily/css', 'cubicBezier/css', 'shadow/css/shorthand'] },
  },
});
const { allTokens } = await sd.getPlatformTokens('css');      // resolved + transformed
// Each token gets its layer and modeDependent flag from cascade.mjs (the layer of its FIRST
// definition, so a brand override of color.action.primary.default stays semantic).
```

Collision warnings are silenced on purpose. Overriding the same path in a later file *is* the theming mechanism, and token-lint already polices what may override what.

**Native gotcha found during implementation:** Style Dictionary's built-in `size/swift/remToCGFloat` and `size/compose/remToDp` treat every dimension as rem, so a `1px` border became `16pt`. The build registers `wds/size/swift` and `wds/size/compose` (rem × 16, px × 1) and uses explicit transform lists instead of the `ios-swift` and `compose` transform groups.

## 9.3 How tokens become…

**CSS variables.** Names are `--wds-` plus the path joined with `-`. Primitives are never emitted (`check-dist` asserts this against the full primitive list).

| Rule | Example output |
|---|---|
| A public token whose value is exactly one reference to another **public** token becomes a `var()` alias, so it follows brand, mode and locale at runtime | `--wds-button-primary-background-default: var(--wds-color-action-primary-default);` |
| Aliases are declared on **every theme scope** (`:root, [data-brand], [data-theme]`), never on `:root` alone. A custom property's `var()` resolves on the element that declares it, and children inherit the *resolved* value. Declared only on `:root`, component tokens froze to the default brand: Brand A buttons stayed blue in a nested scope. The theme preview caught this, and `check-dist` now fails if an alias sits in a `:root`-only or per-theme block. | `:root, [data-brand], [data-theme] { --wds-button-radius: var(--wds-radius-control-md); … }` |
| Everything else is emitted **resolved** | `--wds-color-action-primary-default: #0f766e;` (brand-a light) |
| Translucent colors use `rgba()` (Style Dictionary `color/css`) | `--wds-color-interactive-hover: rgba(0, 0, 0, 0.04);` |
| Composite typography expands into 5 variables. Sub-values that reference a public token stay aliases. | `--wds-typography-body-md-font-family: var(--wds-typography-family-body);` · `--wds-typography-body-md-line-height: 1.5;` |
| Shadows become `box-shadow` shorthand | `--wds-elevation-overlay: 0px 4px 12px -2px rgba(0, 0, 0, 0.12), 0px 2px 4px -1px rgba(0, 0, 0, 0.08);` |

**File assembly.**

| File | Contains | gzip |
|---|---|---|
| `css/base.css` | `:root` with **every** public token at its default (default brand, light), so a page with no `data-*` still renders. Also the `[data-motion="reduce"]` and `prefers-reduced-motion` blocks (durations → 0ms, except `deliberate`). | 2.6 KB |
| `css/<brand>.css` | `[data-brand="<b>"]` with the **brand-variable** tokens (mode-independent tokens whose value differs between any two brands; today 10: 3 font roles, 6 radii, `button.radius`), then `[data-brand][data-theme="light"]` and `…="dark"` with every mode-dependent token and `color-scheme`. Every brand block lists every brand-variable token, so a nested `ThemeScope` with another brand resets correctly. | 2.0 KB |
| `css/locale-th.css` | `:lang(th)` with the 17 typography sub-values that differ (line-height, letter-spacing), plus `[lang]:not(:lang(th))` resetting them for explicit English islands inside Thai pages. Without the reset, `<span lang="en">` would inherit Thai line-heights. Load after `base.css`. | 0.4 KB |
| `css/all-brands.css` | All of the above (Storybook, docs) | 4.8 KB |

A product loads `base.css` + one brand + `locale-th.css` = **3.9 KB gzipped** of token CSS.

**Tailwind v4** (`dist/tailwind/theme.css`):

| Token group | Tailwind mechanism | Utilities |
|---|---|---|
| (reset) | `@theme inline { --*: initial; … }` | removes the whole default theme: palette, numeric spacing, radius, shadows, fonts, type scale, weights, leading, tracking, containers, `animate-*`. The build adds `--spacing-0: 0px` back, so `inset-0`/`m-0`/`p-0`/`top-0` work (a missing zero broke Modal centering, caught in Storybook, now in `check-dist`). Looping animations (`wds-anim-spin`, `-indeterminate`, `-shimmer`) live in `@pongpakbn/ui/styles.css`. |
| Preflight defaults | `--default-font-family`, `--default-mono-font-family`, `--default-transition-duration`, `--default-transition-timing-function` | (body font, transitions) |
| `color.*` | `--color-<path without "color.">` | `bg-surface-card`, `text-text-primary`, `border-border-subtle`, `outline-focus-ring` |
| `space.*`, `size.control.*`, `size.icon.*`, `size.touch-target` | `--spacing-*` (named keys only) | `p-inset-md`, `gap-stack-sm`, `px-layout-gutter`, `h-control-md`, `size-icon-md`, `min-h-touch-target` |
| `size.container.*` | `--container-*` | `max-w-content`, `max-w-prose` |
| `radius.*` | `--radius-*` | `rounded-control-md`, `rounded-pill` |
| `elevation.*` | `--shadow-*` | `shadow-overlay` |
| `typography.family.*` | `--font-*` | `font-body`, `font-display` |
| `motion.easing.*` | `--ease-*` | `ease-standard` |
| `typography.<role>.<size>` | `@utility text-<role>-<size>` | `text-body-md`, `text-heading-lg` |
| `layer.*` | `@utility z-<name>` | `z-modal`, `z-toast` |
| `motion.duration.*` | `@utility duration-<name>` | `duration-fast` |
| `breakpoint.*` (primitive exception) | `--breakpoint-*` raw values | `sm:` … `2xl:` |
| dark variant | `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *))` | `dark:bg-surface-raised` |

Verified by compiling with the real Tailwind CLI in `check-dist`. **Blocked:** `bg-blue-600`, `text-gray-900`, `bg-white`, `p-4`, `gap-2`, `w-64`, `h-10`, `rounded-lg`, `rounded-md`, `shadow-md`, `text-lg`, `text-sm`, `font-sans`, `font-bold`, `leading-6`, `tracking-wide`, `max-w-md`. **Still compile** because Tailwind accepts bare values without a theme: arbitrary values (`bg-[#123456]`, `p-[13px]`) and bare-number utilities (`z-50`, `duration-300`, `opacity-50`, `border-2`). These are the job of `@pongpakbn/eslint-plugin` (`no-arbitrary-values`, `no-raw-scale-utilities`).

**TypeScript** (`dist/ts/index.js` + `index.d.ts`):

```ts
// GENERATED (excerpt)
export type Brand = 'default' | 'brand-a' | 'brand-b';
export type ColorToken = 'color.action.danger.default' | /* … */ 'color.text.secondary';
export type ComponentToken = 'button.danger.background.default' | /* … */ 'button.secondary.foreground';
export type PublicToken = ColorToken | ComponentToken | ElevationToken | LayerToken | MotionToken | RadiusToken | SizeToken | SpaceToken | TypographyToken | /* … */;
export declare const vars: { color: { text: { primary: 'var(--wds-color-text-primary)'; /* … */ } } /* … */ };
export declare function cssVar<T extends PublicToken>(token: T): `var(--wds-${string})`;

// usage — theme-reactive, type-checked:
<Line stroke={vars.color.chart.categorical[1]} />
cssVar('color.blue.600');   // ✗ type error: primitives are not public (verified with tsc in check-dist)
```

**JSON and native.** `dist/json/<brand>.<mode>.json` holds flat resolved values for docs, the Figma sync and reviewers. `dist/native/<brand>.<mode>.json` is nested with dimensions as px numbers (React Native). `dist/native/compose/<Brand><Mode>Tokens.kt` and `dist/native/ios/<Brand><Mode>Tokens.swift` cover colors and dimensions via Style Dictionary's `compose/object` and `ios-swift/class.swift` formats. Typography composites aren't emitted natively yet, because they need a platform type-style mapping (Phase 4).

## 9.4 Validating tokens

| Check | Where | Failure example |
|---|---|---|
| References resolve, no cycles | token-lint + Style Dictionary `brokenReferences: 'throw'` | `"color.action.primary.default" references missing token {color.brand.primary.650}` |
| Layer rules | cascade.mjs (both tools) | `component token "button.radius" may not reference primitive token {radius.400}` ✅ verified |
| Brand files only override | cascade.mjs | `"color.brand-special" does not exist — brand theme files may only override existing tokens` |
| Per-mode brand files only touch mode-dependent tokens | cascade.mjs | `"radius.control.md" is mode-independent — override it in theme.tokens.json, not a per-mode file` ✅ verified |
| Brand slot completeness | token-lint | `[brand-c] primitives.tokens.json is missing brand slot "color.brand.neutral.950"` |
| Light/dark completeness | token-lint + check-dist (per brand block) | `semantic/dark.tokens.json is missing "color.nav.indicator"` |
| Contrast | token-lint | `[brand-a/light] contrast 3.74:1 < 4.5:1 …` ✅ verified |
| No primitives emitted, no dangling `var()` | check-dist | `primitive tokens emitted: --wds-color-blue-600` |
| Tailwind surface | check-dist | `Tailwind generated .p-4, a non-token utility that should not exist` ✅ verified |
| Generated types | check-dist (`tsc --strict`) | `cssVar('color.blue.600')` must be a type error |
| Naming vocabulary | token-lint (Phase 1, not built yet) | `unknown role segment "bg" in color.surface.card.bg (use "background")` |
| `$description` coverage | token-lint warning (Phase 1, not built yet) | semantic token without description |

## 9.5 Detecting unused (and misused) tokens

`tools/usage-scanner` (ts-morph + a PostCSS walker) scans `packages/ui/src` and `apps/*/src` for:

- Tailwind classes, mapped back to tokens through the generated class→token map
- `var(--wds-*)` in CSS and TSX
- `vars.*` and `cssVar('…')` in TS

Outputs (`reports/token-usage.json` plus a Markdown summary posted weekly):

| Report | Action |
|---|---|
| Semantic or component tokens with **0 usages for 2 consecutive releases** | Deprecation candidates (reviewed, not auto-removed: some are brand-only) |
| Deprecated tokens still used, by product | Migration tracking |
| `wds-allow` suppressions | Quarterly review |
| Non-DS interactive elements (`<button>`, `<input>` with styling classes outside `@pongpakbn/ui`) | Adoption gaps |

## 9.5b Tooling that exists today

| Piece | Where | What it does |
|---|---|---|
| `@pongpakbn/eslint-plugin` | `packages/eslint-plugin` | Rules `no-arbitrary-values`, `no-raw-scale-utilities`, `no-dynamic-classnames`, `no-visual-override`, `color-utility-role`, `no-outline-none`. Flat config: `[wds.configs.recommended]`. Suppress one line with a `// wds-allow: reason` comment. |
| `@pongpakbn/stylelint-config` | `packages/stylelint-config` | No hex/rgb()/named colors, no `!important`, no numeric `z-index`. |
| `@pongpakbn/fonts` | `packages/fonts` | Self-hosted IBM Plex Sans (+Thai, +Mono), Inter, Noto Sans Thai (+Looped), Prompt, JetBrains Mono, split by script with `unicode-range`. |
| Turborepo | `turbo.json` | `npm run turbo:build` / `turbo:test` cache unchanged packages. |
| Changesets | `.changeset/` | Fixed version group for tokens, ui, icons, themes, fonts. |
| CI | `.github/workflows/ci.yml` | tokens (lint+build+check) → build → unit tests → Chromium Storybook tests → example build; PRs also need a changeset. |
| Visual regression | `tools/visual`, `visual.yml` | See 9.6. |
| Release | `release.yml` | Changesets "Version Packages" PR; merging it publishes to GitHub Packages. |

## 9.6 Visual regression

**As built:** `npm run visual` opens every story under Components/ and Patterns/ in Chromium (mono, light, Thai, 1024×768) from the built Storybook and compares it with `tools/visual/baseline/*.png` (pixelmatch). Baselines are generated by the `Visual regression` workflow (`update=true`) because font rendering differs per OS. The section below is the fuller target design.

- **Engine:** Playwright `toHaveScreenshot` against the built Storybook, run in a pinned Docker image (`mcr.microsoft.com/playwright:<version>-jammy`) with bundled fonts, so rendering is deterministic. Chromatic is an optional paid alternative (its "modes" map 1:1 to the matrix).
- **Matrix:** stories tagged `visual:matrix` (all core components) render in **every brand × mode theme** (today 4 brands × light/dark = 8) plus `th` locale and `data-contrast="more"` for default/light. Other stories render default/light and brand-b/dark only.
- **Viewport:** 375px (mobile-first) and 1280px.
- **States:** hover, focus-visible and pressed captured through play functions (`userEvent.hover`, `.tab()`).
- **Flake control:** animations disabled (`data-motion="reduce"`), fonts awaited (`document.fonts.ready`), `maxDiffPixelRatio: 0.001`.
- **Baselines** live in git LFS and are updated only through a labelled PR (`visual-update`) reviewed by a DS designer.

```ts
// tests/visual/matrix.spec.ts (sketch)
const themes = [
  ...['default', 'brand-a', 'brand-b'].flatMap((brand) => ['light', 'dark'].map((mode) => ({ brand, mode }))),
];
for (const story of await listStories({ tag: 'visual:matrix' })) {
  for (const { brand, mode } of themes) {
    test(`${story.id} — ${brand}/${mode}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=${story.id}&globals=brand:${brand};mode:${mode};motion:reduce`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('#storybook-root')).toHaveScreenshot();
    });
  }
}
```

## 9.7 Accessibility tests

| Test | How |
|---|---|
| Story-level axe | `@storybook/addon-a11y` with `parameters.a11y.test = 'error'`, run by the Storybook Vitest addon in Playwright browser mode for every story × every theme |
| Keyboard flows | Play functions: `await userEvent.tab(); expect(trigger).toHaveFocus(); await userEvent.keyboard('{Escape}')` |
| Unit-level | `vitest-axe` on rendered components via `@pongpakbn/test-utils` `renderWithTheme()` |
| App routes | `@axe-core/playwright` on product smoke routes, nightly |
| Token contrast | token-lint (gate) |

## 9.8 Unit tests

- **Vitest** + **Testing Library** + `@testing-library/user-event`. Logic-heavy units (AmountInput parsing, date conversion, Thai compact formatter, Combobox filtering) get table-driven tests with Thai fixtures.
- Coverage targets: `@pongpakbn/i18n` and `@pongpakbn/utils` ≥ 95%, `@pongpakbn/ui` ≥ 85% lines (stories + play tests count toward behavior coverage).
- `@pongpakbn/test-utils` exports `renderWithTheme(ui, { brand, mode, locale })`.

## 9.9 Publishing and versioning

| Item | Choice |
|---|---|
| Registry | GitHub Packages (`@pongpakbn` scope). `.npmrc` in products points the scope there. |
| Versioning | Changesets. `fixed` group for core packages, independent brands (see 08 §8.4). |
| Build | `tsup` → ESM only, `sideEffects: ["*.css"]`, `exports` map per entry, `"use client"` banners preserved for RSC. |
| Provenance | `npm publish --provenance` from GitHub Actions OIDC |
| Pre-release | `changeset pre enter next` → `@next` dist-tag |
| Consumers | In-monorepo apps use `workspace:*`. External repos get grouped Dependabot updates (11.16). |

```yaml
# .github/workflows/ci.yml (abridged; the file in the repo is authoritative)
name: CI
on:
  pull_request:
  push: { branches: [main] }
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run tokens                      # gate 1: token-lint -> build -> check-dist
      - run: npm run packages:build              # gate 2: tokens -> icons -> themes -> ui (Turborepo cache)
      - run: npm run packages:test               # gate 3: unit tests (icons, themes, ui + axe, eslint-plugin, stylelint-config)
      - run: npx playwright install --with-deps chromium
      - run: npm run storybook:test              # gate 4: every story in every brand x mode x language, axe on rendered pixels
      - run: npm run build --workspace @pongpakbn/example   # gate 5: the example app still builds
  changeset:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx changeset status --since=origin/${{ github.base_ref }}   # only when published-package source changed
# .github/workflows/visual.yml: screenshot regression on Linux (pull requests + manual; `update=true` regenerates baselines)
# .github/workflows/release.yml: on push to main, Changesets opens "Version Packages" and publishes to GitHub Packages
```

## 9.10 Documenting components in Storybook

**Implemented** in `apps/storybook` (Storybook 10.6, React + Vite 8, Tailwind v4 via `@tailwindcss/vite`). It differs from the plan below in two ways: stories run as tests through `@storybook/addon-vitest` in real Chromium (Vitest browser mode + Playwright), and the theme matrix is a Vitest **project per brand × mode** (`vitest.config.ts` passes `__WDS_TEST_THEME__` to `preview.tsx`), not Chromatic modes. axe runs with `a11y.test: 'error'`, so contrast failures on rendered pixels fail the run. A deliberate low-contrast story proved this. Stories import `@pongpakbn/ui` source through a Vite alias, for HMR without a build step.

| Element | Implementation |
|---|---|
| Story format | CSF3. One `*.stories.tsx` per component: `Default`, every variant, sizes, states, `WithLongThaiText`, `Playground` (args) |
| Docs page | Autodocs + MDX template: Overview → When to use / not use → Anatomy → Props (from TS) → Variants → Accessibility (from contract) → Tokens used (auto-generated table from component token file + a static analysis of classes) → Do / Don't → Changelog |
| Theme toolbar | Globals `brand`, `mode`, `density`, `contrast`, `locale`, `motion` → decorator wraps every story in `<ThemeScope>` + `<I18nProvider>` |
| Foundations | Auto-generated pages from token JSON: color swatches per theme with contrast badges, type scale in th and en, spacing, radius, elevation, motion demos |
| Status badges | `stable`, `experimental`, `deprecated` (Storybook tags) |
| Versioned docs | Deployed per minor at `/v2.4/` with a `latest` alias |

## 9.11 Figma integration

| Direction | Mechanism |
|---|---|
| **Code → Figma (default, on every release)** | `tools/figma-sync` pushes resolved tokens to **Figma Variables** via the REST API (needs a Figma Enterprise plan): collection **Primitives** (one mode per brand: Default/Brand A/Brand B), **Semantic** (modes Light/Dark, aliasing primitives), **Component**. Typography and shadows become Styles. |
| **Figma → Code (design proposals)** | Designers edit in **Tokens Studio** synced to a branch. Its export opens a PR against the token files, which goes through the normal review and token-lint. Never a direct commit to main. Works on any Figma plan. |
| Components | **Figma Code Connect** maps Figma library components to `@pongpakbn/ui` imports, so Dev Mode shows real code snippets (`<Button variant="primary" size="md">`). |
| Naming parity | Figma variable names use `/` for the same path (`color/action/primary/default`). The sync fails if a name doesn't map 1:1. |
| Drift check | Weekly job compares Figma Variables with `dist/json` and opens an issue on mismatch. |
