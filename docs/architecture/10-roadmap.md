# 10 — Implementation roadmap

**Assumed team:** 1 DS owner, 1–2 DS designers, 3 UI engineers, a part-time a11y champion, and one pilot product team per phase. Effort: **S** ≈ ≤2 weeks, **M** ≈ 3–6 weeks, **L** ≈ 6–10 weeks of team effort. Phases overlap. Phase 2 starts once Phase 1's token build is stable.

## Overview

```text
Month:      1        2        3        4        5        6        7        8
Phase 1  ████████████                                            Foundations           (L)
Phase 2           ████████████████████                           Core components       (L)
Phase 3                         ████████████████████             Advanced + patterns   (L)
Phase 4                                   ████████████████████   Multi-brand + adoption (M)
Pilot       product-a (default→brand-a) ─────────► product-b (brand-b) ─────►
```

## Phase 1 — Foundations

**Status (2026-11-16):** done in this repo: token sources for 4 brands (default, brand-a, brand-b, mono; since 2026-12-12 only `default` remains, see 08 section 8.14), token-lint (refs, layers, slots, modes, contrast), the Style Dictionary build (CSS, Tailwind v4 theme, TypeScript, JSON, Swift/Compose) and `check-dist` verification. `@pongpakbn/themes` (ThemeProvider, useTheme, ThemeScope, no-flash ThemeScript, server cookie reader) and Storybook are also done. Since then: contrast-more and density overlays, naming vocabulary and `$description` check, self-hosted Thai-subset fonts (`@pongpakbn/fonts`), `@pongpakbn/eslint-plugin` (6 rules), `@pongpakbn/stylelint-config`, Turborepo, Changesets, and GitHub Actions (CI, visual regression, release) are in place. Needs your action: create the GitHub repo and set the package scope to the owner (see BACKLOG.md).

| Item | Detail |
|---|---|
| **Deliverables** | Monorepo (npm workspaces, Turborepo, Changesets, CI skeleton). `@pongpakbn/tokens` with primitives (color, typography, spacing, sizing, radius, border, shadow, z-index, motion, opacity, breakpoints), semantic `base`/`light`/`dark`/`locale-th`, density and contrast overlays. `default` brand package defining slots. Style Dictionary build → CSS, Tailwind `theme.css`, TS types. token-lint promoted from prototype (adds vocabulary, schema, description coverage). `@pongpakbn/themes`: ThemeProvider, ThemeScope, no-flash script, preflight, forced-colors CSS. Font loading strategy with Thai subsets. Storybook shell with theme/locale toolbar and Foundations pages. `@pongpakbn/eslint-plugin` v0 (`no-arbitrary-values`, `no-raw-style-values` as warnings). ADR-001…014 written. |
| **Acceptance criteria** | `npm run packages:build` from clean in < 3 min. token-lint passes: 0 broken refs, 0 layer violations, 100% light/dark parity, **0 contrast failures across all themes**. Tailwind in a sample app compiles `bg-surface-card` but **fails** on `bg-blue-600` and `p-4`. Theme toggle has no flash on hard reload (verified in Lighthouse and a slow-3G recording). `:lang(th)` line-heights applied and no clipped marks in the stress-string story. Reduced-motion and forced-colors demos work. |
| **Dependencies** | Brand-neutral default palette approved by design. Font licenses confirmed (OFL faces). GitHub Packages access. |
| **Effort** | **L** |
| **Risks** | Over-designing the token set before components exist → *timebox semantic tokens to what Phase 2 components need. Add the rest later via RFC.* Tailwind v4 / shadcn integration surprises → *spike in week 1.* Team disagreement on naming → *the ADR decides it, and token-lint enforces it.* |

## Phase 2 — Core components

**Status (2026-11-16):** core set done. `@pongpakbn/ui` ships 31 components: Button, IconButton, Tooltip, Card, Badge, Tag, Alert, Field, Input, Textarea, AmountInput, Select, Checkbox, RadioGroup, Switch, Tabs, Progress, Skeleton, EmptyState, LoadingState, ErrorState, Toast, List/ListItem, Navigation, Sidebar, BottomNavigation, plus Phase 3 overlays (Modal, Drawer, Popover, DropdownMenu) and Spinner. Also `cn()`, `WdsProvider` (th/en) and `@pongpakbn/icons` (42 icons). 81 Vitest + axe tests. Storybook has 84 stories, including 5 patterns (app shell, delete with undo, form with error summary, list states, filters), each running as a Chromium test in 4 brands × 2 modes × 2 languages (1,344 tests). Since then: layout primitives, `card`/`badge`/`control`/`nav`/`table` component tokens, and a screenshot visual-regression runner (`tools/visual`, baselines are generated on Linux CI).

| Item | Detail |
|---|---|
| **Deliverables** | Layout primitives (Box, Stack, Inline, Grid, Container) and Field system (Field, Label, HelperText, ErrorText). **Actions:** Button, IconButton. **Forms:** Input, Textarea, Select, Checkbox, Radio, Switch, AmountInput. **Display:** Card, ListItem, Badge, Tag. **Navigation:** Navigation, Tabs, BottomNavigation. **Feedback:** Alert, Toast, Tooltip, Progress, Skeleton, EmptyState, LoadingState, ErrorState. `@pongpakbn/icons` pipeline (≈120 icons). `@pongpakbn/i18n` formatters + DS messages th/en. `@pongpakbn/hooks`. Component tokens: `button`, `control`, `card`, `badge`, `nav`. Contracts finalized (05). |
| **Acceptance criteria** | Every component: contract merged before code. Stories for all variants × sizes × states. Play tests for keyboard flows. **axe: 0 serious/critical violations in every brand × mode theme.** Visual baselines approved at 375px and 1280px. Thai and English stories. ≥85% coverage. Pilot product A builds one real flow (e.g. settings or profile) using only `@pongpakbn/ui` with 0 lint suppressions. Bundle: Button + Input + Card < 12 KB gz (excluding React and Radix shared). |
| **Dependencies** | Phase 1 token build and Tailwind theme stable. Icon set style decided. Radix/shadcn version pinned. |
| **Effort** | **L** |
| **Risks** | shadcn components carry assumptions (Tailwind defaults, `--primary` names) → *alias layer (04 §4.3) plus a restyle pass per component.* Scope creep on variants → *variants only with ≥2 real use cases.* AmountInput edge cases (paste, locale separators) → *table-driven tests with Thai fixtures first.* |

## Phase 3 — Advanced components and patterns

**Status (2026-11-16):** partly done. Modal, Drawer (incl. bottom sheet), Popover, DropdownMenu, Sidebar and the first 5 Storybook patterns are built. Since then: Combobox, DatePicker/DateRangePicker (พ.ศ.), DataTable, Chart, Stepper and 4 more patterns (sign-in/sign-up, settings list, multi-step form, table toolbar) are built. Still open: `usage-scanner`, and the manual screen-reader sign-off.

| Item | Detail |
|---|---|
| **Deliverables** | Combobox (async, multi), DatePicker (single/range, Buddhist calendar, mobile sheet), Modal, Drawer (incl. bottom sheet with snap points), Popover, Sidebar, Table primitives + DataTable (TanStack: sort, select, paginate, virtualize, mobile stacked layout), Chart (Recharts wrapper, 5 chart types, table alternative, keyboard points). Component tokens: `dialog`, `table`. **Patterns** in the shadcn registry: form layout and error summary, multi-step form, filter bar, data-table toolbar, settings section, auth forms, dashboard tile. Complex-form guidance (validation timing, server errors, autosave). `usage-scanner` v1. |
| **Acceptance criteria** | APG keyboard patterns fully implemented and verified with VoiceOver iOS + NVDA in th and en (manual checklist signed). DataTable renders 10k rows virtualized at 60fps on a mid-range Android device. DatePicker round-trips BE ↔ ISO with zero off-by-one across DST and timezone tests. Charts pass axe and provide table alternatives. Modal/Drawer focus trap and return verified. Pilot product A ships a data-heavy screen; product B starts a form-heavy flow. |
| **Dependencies** | Phase 2 Field system, Popover positioning (Floating UI via Radix), i18n date utils. |
| **Effort** | **L** |
| **Risks** | DataTable becomes a framework → *headless core + one opinionated `DataTable`; edge needs go to patterns.* Chart a11y is hard → *limit chart types, require the table alternative.* Bottom-sheet gestures vs a11y → *close button always present, gestures optional.* |

## Phase 4 — Multi-brand and product onboarding

| Item | Detail |
|---|---|
| **Deliverables** | `@pongpakbn/brand-a` and `@pongpakbn/brand-b` (primitives, theme overrides, fonts, logos, `brand.config.ts`). Per-brand CSS bundles. `create-brand` generator. Visual regression matrix across all brands. High-contrast overlays for all brands. Figma Variables sync with brand modes + Code Connect. Governance docs live (08), CODEOWNERS enforced, lint rules promoted to **error**. Adoption dashboard. Onboarding guides for new brands and new products. Native token outputs (JSON → Swift/Compose) as a spike. |
| **Acceptance criteria** | **A new brand is onboarded in ≤ 2 days with 0 changes to `packages/ui`** (measured with a "brand-c" dry run). All brands × modes pass token-lint contrast and axe. Product A runs on Brand A and Product B on Brand B in production. Switching `data-brand` in Storybook re-themes every component with no code change. Adoption: ≥90% of interactive elements in pilot products come from `@pongpakbn/ui`. Lint suppressions < 10 per product. |
| **Dependencies** | Brand palettes and fonts from product designers. Figma Enterprise (or Tokens Studio fallback). Phases 2–3 stable. |
| **Effort** | **M** |
| **Risks** | A brand palette fails contrast at many steps → *token-lint reports exactly which overrides are needed. DS designer pairs with the brand designer.* A brand wants things the slot model can't express → *escalation ladder (01 §1.6).* Product teams resist lint errors → *one-minor warning period plus codemods and pairing.* |

---

## New brand onboarding checklist

```text
Setup (product team, ~0.5 day)
[ ] npm run create-brand brand-c       → scaffolds packages/brands/brand-c from default
[ ] Fill tokens/primitives.tokens.json: color.brand.primary/accent (11 steps each),
    neutral (0, 50–950), font.family.brand.body/display/mono
    - Prefer referencing core hues; custom hex scales must be perceptually even
[ ] Add fonts/ (woff2, Thai + Latin subsets, fonts.css with unicode-range and
    metric-matched fallbacks) and assets/ (logo.svg, logo-inverse.svg, favicons)
[ ] brand.config.ts: id, displayName, defaultMode, preload fonts

Validate (~0.5 day)
[ ] node tools/token-lint/validate.mjs → fix any contrast failures by adding
    theme.light/dark.tokens.json overrides (shift steps), NOT by editing semantic files
[ ] Optional personality overrides in theme.tokens.json: radius.*, typography.family.display,
    component tokens (button.radius, card.elevation…)
[ ] Storybook: switch brand toolbar → review every component in light/dark, th/en
[ ] Visual baselines generated for brand-c; DS designer approves

Ship (~1 day)
[ ] CODEOWNERS entry (product team + DS)
[ ] Changeset for @pongpakbn/brand-c (independent version, peer @pongpakbn/tokens ^N)
[ ] Figma: brand mode added to Primitives collection via sync
[ ] Product app imports @pongpakbn/tailwind-config/brand-c.css and sets data-brand="brand-c"
[ ] No file under packages/ui changed (CI check: brand PRs touching packages/ui fail)
```

## New product onboarding checklist

```text
[ ] App scaffolded in apps/<product> from template (Next.js + @pongpakbn/* + lint config)
[ ] <html lang data-brand> set server-side; theme script inlined; fonts preloaded
[ ] app.css imports exactly one brand bundle
[ ] @pongpakbn/eslint-plugin + @pongpakbn/stylelint-config enabled (errors), jsx-a11y enabled
[ ] I18nProvider bridged to the product i18n library; locales/{th,en} created
[ ] CODEOWNERS for apps/<product>
[ ] Product designer added to Figma library, Code Connect enabled
[ ] Kick-off: 1-hour DS walkthrough (tokens, contracts, contribution flow)
[ ] Usage-scanner baseline recorded; adoption target agreed
```
