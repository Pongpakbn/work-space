# Workspace Design System — Architecture

Architecture for one shared, multi-brand design system serving many products. It covers Thai and English, light and dark, mobile-first web, and a path to native. This is the **architecture**, not a component library: it has contracts, token model, theming, governance and roadmap, plus a small set of real, validated DTCG token files and a working token validator that prove the model.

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

## Working artifacts

```text
packages/tokens/src/primitives/*.tokens.json      L1 core primitives (color, typography, spacing, shape, system)
packages/tokens/src/semantic/*.tokens.json        L2 base, light, dark, locale-th
packages/tokens/src/components/button.tokens.json L3 example
packages/tokens/build/cascade.mjs                 shared source order + layer rules (lint and build)
packages/tokens/build/build.mjs                   Style Dictionary 5 build → dist/{css,tailwind,ts,json,native}
packages/tokens/build/check-dist.mjs              verifies dist incl. real tsc + Tailwind v4 compile
packages/brands/{default,brand-a,brand-b,mono}/tokens  brand slot files + theme mappings (mono = black-and-white)
packages/icons                                    @wds/icons: 42 original line icons, linted SVG source → React components (6 tests)
packages/themes                                   @wds/themes: ThemeProvider, useTheme, ThemeScope, no-flash ThemeScript, server cookie reader (10 tests)
packages/ui                                       @wds/ui v0.1: 31 components on Radix, token-only styling, 81 tests (keyboard, ARIA, timing, axe)
apps/example                                      Next.js 16 sample product app using @wds/tokens + @wds/ui
apps/storybook                                    Storybook 10: guides, foundations, 31 component docs, 5 patterns, theme/language toolbar, All-themes view; 84 stories run as browser tests (play + axe) in 4 brands × 2 modes × 2 languages = 1,344 tests
tools/token-lint/validate.mjs                     zero-dependency validator
tools/token-lint/contrast-pairs.json              84 fg/bg pairs checked in every theme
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

The build emits 279 CSS variables across 8 complete theme blocks, with 0 primitives. An app's token CSS (base + one brand + Thai) is 3.9 KB gzipped. Tailwind's default palette and scales don't compile against the generated theme. Details: [09 Build & DX](docs/architecture/09-build-and-dx.md).

Visual preview of all 8 themes (sample markup on the real generated CSS, Thai/English toggle):

```bash
npm run preview
```

```bash
node apps/preview/serve.mjs
```

Then open http://localhost:4300.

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

Current result: 4 brands × 2 modes = 8 themes, 253 primitive / 181 semantic / 30 component tokens per theme, **672 contrast checks, 0 failing**. Negative tests confirm it catches contrast failures (removing Brand A's light override fails at 3.74:1) and layer violations (a component token referencing a primitive).

## Assumptions

| # | Assumption | Default chosen |
|---|---|---|
| A1 | Framework versions | React 19, TypeScript 5.x, **Tailwind CSS v4** (CSS-first `@theme`), shadcn/ui on **Radix**, Storybook 9+, Style Dictionary v4+ in DTCG mode |
| A2 | Monorepo tooling | pnpm workspaces, Turborepo, Changesets, GitHub Actions, GitHub Packages |
| A3 | Names | Package scope `@wds/*`, CSS variable prefix `--wds-` |
| A4 | Brand per app | Each product app runs **one** brand, set server-side. Runtime switching is supported for Storybook and nested scopes. |
| A5 | Locales | `th-TH` primary, `en` secondary with en-GB conventions. Display timezone Asia/Bangkok. Thai dates in Buddhist era by default (display only). |
| A6 | Browser support | Last 2 versions of evergreen browsers, iOS Safari 16.4+, Android Chrome 2 latest (needed for `@layer`, `:focus-visible`, `forced-colors`, `text-wrap`) |
| A7 | Native | Tokens shared now (JSON/Swift/Compose outputs). Native components implement the same contracts later. |
| A8 | Figma | Figma Variables via REST needs an Enterprise plan. Tokens Studio is the fallback for design-side edits. |
| A9 | DTCG value format | Hex strings and `"0.25rem"` dimension strings (widest tooling support). Migrate to the 2025 stable spec object formats once Style Dictionary and Figma sync support them end to end. |
| A10 | Team | ~1 owner, 1–2 designers, 3 UI engineers, a part-time a11y champion |
