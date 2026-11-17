# 02 — Repository structure

**Tooling assumptions:** npm workspaces, Turborepo for task orchestration and caching, Changesets for versioning, GitHub Actions for CI, GitHub Packages as the private npm registry, package scope `@pongpakbn/*` (workspace design system).

```text
workspace-design-system/
├─ package.json                      # root scripts + npm workspaces (tokens, tokens:lint, tokens:build, tokens:check)
├─ turbo.json                        # task graph: tokens:build → themes:build → ui:build → test/storybook
├─ tsconfig.base.json                # strict TS, path aliases for workspace packages
├─ .changeset/
│  ├─ config.json                    # "fixed": [["@pongpakbn/tokens","@pongpakbn/themes","@pongpakbn/ui","@pongpakbn/icons",
│  │                                 #            "@pongpakbn/hooks","@pongpakbn/utils","@pongpakbn/i18n"]]
│  └─ README.md
├─ .github/
│  ├─ CODEOWNERS                     # ownership map (see bottom of this file)
│  ├─ pull_request_template.md       # checklist: tokens? a11y? th/en? changeset? screenshots?
│  ├─ ISSUE_TEMPLATE/
│  │  ├─ token-request.yml           # semantic-token RFC form
│  │  ├─ component-request.yml       # new component / variant proposal
│  │  └─ bug.yml
│  └─ workflows/
│     ├─ ci.yml                      # PR: install → token-lint → build → typecheck → lint → unit → a11y → visual
│     ├─ release.yml                 # main: changesets version PR / publish
│     ├─ storybook-deploy.yml        # main: publish Storybook to internal static host
│     └─ figma-sync.yml              # release: push tokens to Figma Variables
│
├─ packages/
│  ├─ tokens/                        # @pongpakbn/tokens — DATA. No runtime code.
│  │  ├─ src/
│  │  │  ├─ primitives/              # L1 — shared raw scales. Never emitted to CSS.
│  │  │  │  ├─ color.tokens.json
│  │  │  │  ├─ typography.tokens.json
│  │  │  │  ├─ spacing.tokens.json   # space.* and size.*
│  │  │  │  ├─ shape.tokens.json     # radius, border-width, shadow, opacity
│  │  │  │  └─ system.tokens.json    # duration, easing, zindex, breakpoint
│  │  │  ├─ semantic/                # L2 — the public contract
│  │  │  │  ├─ base.tokens.json      # mode-independent: typography, space, size, radius, motion, layer
│  │  │  │  ├─ light.tokens.json     # colors + elevation, light
│  │  │  │  ├─ dark.tokens.json      # colors + elevation, dark (same keys as light)
│  │  │  │  ├─ contrast-more.light.tokens.json   # high-contrast overlay (subset)
│  │  │  │  ├─ contrast-more.dark.tokens.json
│  │  │  │  ├─ density-compact.tokens.json       # space/size overlay
│  │  │  │  └─ locale-th.tokens.json # Thai line-height / letter-spacing overlay
│  │  │  └─ components/              # L3 — only where justified (see 03-token-architecture §3.3)
│  │  │     ├─ button.tokens.json
│  │  │     ├─ control.tokens.json   # shared by Input, Textarea, Select, Combobox, DatePicker, AmountInput
│  │  │     ├─ card.tokens.json
│  │  │     ├─ badge.tokens.json     # Badge + Tag
│  │  │     ├─ dialog.tokens.json    # Modal + Drawer
│  │  │     ├─ nav.tokens.json       # Navigation, Sidebar, BottomNavigation
│  │  │     └─ table.tokens.json
│  │  ├─ build/                      # IMPLEMENTED — see 09-build-and-dx
│  │  │  ├─ cascade.mjs              # source order + layer rules; shared with tools/token-lint
│  │  │  ├─ build.mjs                # Style Dictionary per brand × mode cell → all outputs below
│  │  │  └─ check-dist.mjs           # verifies dist: no primitives, no dangling var(), tsc, Tailwind compile
│  │  ├─ dist/                       # generated, git-ignored, published
│  │  │  ├─ css/
│  │  │  │  ├─ base.css              # :root defaults for every public token + reduced-motion blocks
│  │  │  │  ├─ default.css           # [data-brand] brand-variable tokens + light/dark blocks
│  │  │  │  ├─ brand-a.css
│  │  │  │  ├─ brand-b.css
│  │  │  │  ├─ all-brands.css        # Storybook / docs only
│  │  │  │  └─ locale-th.css         # :lang(th) typography overrides
│  │  │  ├─ tailwind/theme.css       # Tailwind v4 @theme inline (defaults reset) + @utility roles
│  │  │  ├─ ts/index.js, index.d.ts  # token unions, vars map, cssVar()
│  │  │  ├─ json/<brand>.<mode>.json # flat resolved values (docs, Figma sync)
│  │  │  └─ native/                  # <brand>.<mode>.json (px), compose/*.kt, ios/*.swift
│  │  └─ package.json                # exports: ".", "./css/*", "./tailwind", "./json/*", "./native/*"
│  │
│  ├─ brands/                        # one workspace package per brand; PRODUCT-OWNED, DS-reviewed
│  │  ├─ default/                    # @pongpakbn/brand-default (DS-owned reference brand; defines the slot set)
│  │  │  ├─ tokens/primitives.tokens.json
│  │  │  └─ package.json
│  │  ├─ brand-a/                    # @pongpakbn/brand-a
│  │  │  ├─ tokens/
│  │  │  │  ├─ primitives.tokens.json        # REQUIRED: fills every brand slot
│  │  │  │  ├─ theme.tokens.json             # optional: mode-independent overrides
│  │  │  │  ├─ theme.light.tokens.json       # optional: light-only overrides
│  │  │  │  └─ theme.dark.tokens.json        # optional: dark-only overrides
│  │  │  ├─ fonts/                   # self-hosted woff2 + fonts.css (@font-face, unicode-range)
│  │  │  ├─ assets/                  # logo.svg, logo-inverse.svg, favicon set, og-image template
│  │  │  ├─ brand.config.ts          # { id, displayName, defaultMode, fonts: [...preload], meta }
│  │  │  ├─ CHANGELOG.md
│  │  │  └─ package.json             # peerDependencies: { "@pongpakbn/tokens": "^2.0.0" }
│  │  └─ brand-b/                    # same shape
│  │
│  ├─ themes/                        # @pongpakbn/themes — RUNTIME theming (tiny, framework-light)
│  │  ├─ src/
│  │  │  ├─ ThemeProvider.tsx        # context: brand, mode preference, resolved mode, density, contrast
│  │  │  ├─ ThemeScope.tsx           # nested scope: always sets data-brand AND data-theme
│  │  │  ├─ theme-script.ts          # inline <head> script string (no-flash), ~600 bytes
│  │  │  ├─ use-theme.ts             # hook: { mode, setMode, resolvedMode, brand, … }
│  │  │  ├─ use-token-value.ts       # reads computed var for canvas/SVG libs, re-reads on theme change
│  │  │  ├─ storage.ts               # cookie + localStorage persistence ("wds-theme")
│  │  │  └─ index.ts
│  │  ├─ css/
│  │  │  ├─ preflight.css            # color-scheme, font smoothing, focus-visible base, reduced motion
│  │  │  └─ forced-colors.css        # Windows High Contrast fixes
│  │  └─ package.json
│  │
│  ├─ ui/                            # @pongpakbn/ui — core components
│  │  ├─ src/
│  │  │  ├─ components/
│  │  │  │  ├─ button/
│  │  │  │  │  ├─ button.tsx          # implementation (Radix Slot + cva)
│  │  │  │  │  ├─ button.variants.ts  # cva variant map → token-backed classes ONLY
│  │  │  │  │  ├─ button.contract.md  # human contract (mirrors 05-component-contracts)
│  │  │  │  │  ├─ button.stories.tsx  # Storybook CSF3 + play tests + a11y
│  │  │  │  │  ├─ button.test.tsx     # Vitest + Testing Library
│  │  │  │  │  └─ index.ts
│  │  │  │  ├─ icon-button/ input/ textarea/ select/ combobox/ checkbox/ radio/ switch/
│  │  │  │  ├─ date-picker/ amount-input/ tag/ badge/ card/ list-item/ table/ tabs/
│  │  │  │  ├─ navigation/ sidebar/ bottom-navigation/ modal/ drawer/ popover/ tooltip/
│  │  │  │  ├─ toast/ alert/ progress/ skeleton/ chart/
│  │  │  │  └─ states/               # empty-state/, loading-state/, error-state/
│  │  │  ├─ layout/                  # Box, Stack, Inline, Grid, Container, Spacer (token-only props)
│  │  │  ├─ primitives/              # Field, Label, HelperText, ErrorText, VisuallyHidden, Portal, FocusRing
│  │  │  ├─ lib/
│  │  │  │  ├─ cn.ts                 # tailwind-merge configured with WDS class groups
│  │  │  │  └─ create-variants.ts    # cva wrapper that rejects non-token classes in dev
│  │  │  └─ index.ts                 # explicit named exports (tree-shakable), no barrels of barrels
│  │  ├─ registry/                   # private shadcn registry: copy-and-adapt PATTERNS (not core)
│  │  │  ├─ registry.json
│  │  │  └─ blocks/                  # login-form, settings-page, filter-bar, data-table-toolbar …
│  │  └─ package.json                # peerDependencies: react, react-dom, @pongpakbn/themes
│  │
│  ├─ icons/                         # @pongpakbn/icons
│  │  ├─ svg/                        # source SVGs, 24px grid, 1.5px stroke, currentColor only
│  │  ├─ scripts/build-icons.ts      # SVGO → React components (+ native vector drawables later)
│  │  ├─ src/generated/              # git-ignored
│  │  └─ package.json
│  ├─ hooks/                         # @pongpakbn/hooks — useMediaQuery, useReducedMotion, useControllableState,
│  │                                 #   useDisclosure, useFocusReturn, useBreakpoint, useId (SSR-safe)
│  ├─ utils/                         # @pongpakbn/utils — contrast(), compose refs, polymorphic helpers, assertNever
│  ├─ i18n/                          # @pongpakbn/i18n — formatNumber/Currency/Percent/Date, Buddhist calendar,
│  │  ├─ src/format/                 #   DS-internal messages (th/en), I18nProvider (locale + messages)
│  │  ├─ src/messages/{th,en}.json
│  │  └─ package.json
│  ├─ eslint-plugin/                 # @pongpakbn/eslint-plugin — custom rules (see 08-governance §8.9)
│  ├─ stylelint-config/              # @pongpakbn/stylelint-config — bans raw colors/px in product CSS
│  ├─ tailwind-config/               # @pongpakbn/tailwind-config — app.css entry that imports theme + resets
│  ├─ tsconfig/                      # @pongpakbn/tsconfig — base, react-library, nextjs
│  └─ test-utils/                    # @pongpakbn/test-utils — renderWithTheme(brand, mode, locale), axe matchers
│
├─ apps/
│  ├─ storybook/                     # Storybook 9+: composes stories from packages/ui + brand toolbar
│  │  ├─ .storybook/
│  │  │  ├─ main.ts                  # stories globs, addons: a11y, themes, vitest, docs
│  │  │  ├─ preview.tsx              # globalTypes: brand, mode, density, contrast, locale → ThemeScope
│  │  │  └─ modes.ts                 # visual-regression theme matrix
│  │  └─ docs/                       # MDX: Foundations (color, type, space…), Patterns, Contributing
│  ├─ product-a/                     # Next.js app — data-brand="brand-a"
│  │  ├─ src/
│  │  │  ├─ app/                     # routes
│  │  │  ├─ components/              # DOMAIN components built from @pongpakbn/ui (product-owned)
│  │  │  ├─ patterns/                # product patterns (copied from registry & adapted)
│  │  │  └─ locales/{th,en}/*.json   # product copy (product-owned)
│  │  ├─ app.css                     # @import "@pongpakbn/tailwind-config/brand-a.css";
│  │  └─ package.json                # depends on @pongpakbn/ui, @pongpakbn/brand-a (workspace:*)
│  ├─ product-b/
│  └─ playground/                    # sandbox app that renders every component × theme (manual QA)
│
├─ tools/
│  ├─ token-lint/                    # refs, layers, slots, mode completeness, contrast matrix (working prototype)
│  │  ├─ validate.mjs
│  │  └─ contrast-pairs.json
│  ├─ create-brand/                  # `npm run create-brand -- brand-c` → scaffolds packages/brands/brand-c
│  ├─ create-component/              # scaffolds component folder with contract, story, test
│  ├─ codemods/                      # jscodeshift transforms for breaking changes (token renames, prop renames)
│  ├─ usage-scanner/                 # scans apps/* for token + component usage → adoption dashboard
│  └─ figma-sync/                    # push tokens → Figma Variables; pull Tokens Studio PRs
│
├─ tests/
│  ├─ visual/                        # Playwright toHaveScreenshot over Storybook (Docker-pinned)
│  │  ├─ playwright.config.ts
│  │  └─ matrix.spec.ts
│  ├─ a11y/                          # axe over every story × theme; keyboard-flow e2e specs
│  └─ e2e/                           # cross-component flows in apps/playground
│
└─ docs/
   ├─ architecture/                  # THIS document set
   ├─ adr/                           # 0001-dtcg-source-of-truth.md … (template below)
   ├─ governance/                    # contribution, review matrix, deprecation, release
   ├─ onboarding/
   │  ├─ new-brand.md                # checklist (see 10-roadmap Phase 4)
   │  └─ new-product.md
   └─ CHANGELOG-POLICY.md
```

## 2.1 What each top-level area is responsible for

| Path | Owner | Published? | Responsibility | Must not contain |
|---|---|---|---|---|
| `packages/tokens` | DS team | yes | Token source, build, and generated outputs | Brand values, React code |
| `packages/brands/*` | Product team (DS reviews) | yes, independent version | Brand slot values, overrides, fonts, logos | New token names, components |
| `packages/themes` | DS team | yes | Applying themes at runtime, persistence, no-flash | Token values (they come from `@pongpakbn/tokens`) |
| `packages/ui` | DS team | yes | Core components, layout primitives, the pattern registry | Business logic, product copy, raw values |
| `packages/icons` | DS team (+ contributors) | yes | Icon source and generated components | Colored or multi-tone icons (illustrations go elsewhere) |
| `packages/hooks`, `utils`, `i18n` | DS team | yes | Shared behavior, formatting, DS messages | Product formatting rules |
| `packages/eslint-plugin`, `stylelint-config`, `tailwind-config`, `tsconfig` | DS team | yes | Guard rails and shared config | — |
| `apps/storybook` | DS team | deployed | Documentation and the test harness | Product-specific stories |
| `apps/product-*` | Product team | deployed | Domain UI, patterns, logic, copy | Edits to `@pongpakbn/ui` source, primitives, raw values |
| `tools/*` | DS team | no | Developer tooling | — |
| `tests/*` | DS team | no | Cross-package visual, a11y and e2e | Unit tests (those sit next to components) |

## 2.2 CODEOWNERS (excerpt)

```text
# Default: design-system team reviews everything shared
*                                   @org/design-system

# Tokens: semantic + component layers need a DS designer AND a DS engineer
/packages/tokens/src/semantic/      @org/design-system-designers @org/design-system-engineers
/packages/tokens/src/components/    @org/design-system-designers @org/design-system-engineers

# Brands: product owns values, DS must co-approve (contrast + slot rules)
/packages/brands/brand-a/           @org/product-a @org/design-system
/packages/brands/brand-b/           @org/product-b @org/design-system

# Products own their apps outright
/apps/product-a/                    @org/product-a
/apps/product-b/                    @org/product-b

# Accessibility-sensitive files need the a11y champion
/tools/token-lint/contrast-pairs.json  @org/design-system @org/a11y-champions
/packages/ui/src/primitives/        @org/design-system @org/a11y-champions
```

## 2.3 ADR template (`docs/adr/0000-template.md`)

```markdown
# ADR-NNNN: <decision in one line>
- Status: proposed | accepted | superseded by ADR-XXXX
- Date: YYYY-MM-DD   - Deciders: <names>
## Context        — forces at play, constraints
## Decision       — what we will do
## Consequences   — positive, negative, follow-ups
## Alternatives   — considered and why rejected
```
