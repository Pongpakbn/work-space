# 01 — Executive architecture overview

## 1.1 The architecture in one paragraph

One monorepo holds a **token pipeline**, a **runtime theming layer**, and a **component library**, and every product consumes all three. Design decisions live only in DTCG token files. A build step (Style Dictionary) turns them into CSS custom properties, a Tailwind v4 theme, TypeScript types, and native outputs. Components are built once, with shadcn/ui on Radix as the starting point, and read **semantic** and **component** tokens only. A brand is not a fork. It is data: a *brand primitive file* fills a fixed set of **brand slots** (`color.brand.primary.*`, `color.brand.neutral.*`, `font.family.brand.*`), and an optional *brand theme mapping* remaps a few semantic or component tokens where the brand needs a different decision. Theme selection happens at runtime through `data-brand`, `data-theme`, `data-density` and `data-contrast` attributes on any element. Primitives are **never emitted** to CSS or Tailwind, so product code cannot reach them even by accident.

## 1.2 System architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                         SOURCE OF TRUTH (DTCG JSON)                          │
│                                                                              │
│  packages/tokens/src                         packages/brands/<brand>/tokens  │
│  ├─ primitives/   (L1, shared)               ├─ primitives.tokens.json  (L1) │
│  ├─ semantic/     (L2: base, light, dark,    ├─ theme.tokens.json       (L2/3│
│  │                 locale-th, density, hc)   ├─ theme.light.tokens.json  ovr)│
│  └─ components/   (L3)                       └─ theme.dark.tokens.json       │
└───────────────┬───────────────────────────────────────────┬──────────────────┘
                │ token-lint (refs, layers, slots, contrast) │  Figma Variables
                ▼                                            ◄──── sync (2-way
┌──────────────────────────────────────────────┐                   via PR)
│  BUILD: Style Dictionary v4 (DTCG mode)      │
│  brand × mode × {density, contrast} matrix   │
└───┬───────────┬───────────┬───────────┬──────┘
    ▼           ▼           ▼           ▼
 tokens.css  theme.css    tokens.d.ts  native/*.json, Swift, Compose
 (CSS vars)  (Tailwind    (types +
             @theme)       var() map)
    │           │           │
    └─────┬─────┴─────┬─────┘
          ▼           ▼
┌──────────────────┐ ┌───────────────────────────────────────────────┐
│ @pongpakbn/themes      │ │ @pongpakbn/ui  (React + Radix + Tailwind + cva)     │
│ ThemeProvider    │ │ core components, read semantic/component      │
│ no-flash script  │ │ tokens only; Storybook docs + tests           │
│ font loading     │ │ @pongpakbn/icons · @pongpakbn/hooks · @pongpakbn/utils · @pongpakbn/i18n
└────────┬─────────┘ └──────────────────────┬────────────────────────┘
         └────────────────┬─────────────────┘
                          ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ PRODUCTS (apps/product-a, apps/product-b, …)                                 │
│ <html data-brand="brand-a" data-theme="dark" lang="th">                      │
│ Domain components + patterns built FROM @pongpakbn/ui. Business logic, copy, i18n. │
│ Guard rails: @pongpakbn/eslint-plugin, stylelint, CODEOWNERS, CI token-lint        │
└──────────────────────────────────────────────────────────────────────────────┘
```

## 1.3 Token flow: primitive → semantic → component → UI

```text
 L1 PRIMITIVE (raw, never shipped)   L2 SEMANTIC (the contract)        L3 COMPONENT (optional)      UI
 ────────────────────────────────    ──────────────────────────        ──────────────────────       ──────────────
 color.blue.600  #2563eb
        ▲
        │ brand slot (default brand file)
 color.brand.primary.600 ──────────► color.action.primary.default ───► button.primary.background ─► <Button>
                                     (light.tokens.json)               .default                     bg-[--wds-button-
                                                                                                     primary-background-
 color.brand.neutral.0 ────────────► color.action.primary.foreground ► button.primary.foreground     default]
                                                                                                    
 radius.400  0.5rem ───────────────► radius.control.md ──────────────► button.radius ─────────────► rounded-[--wds-
                                                                                                     button-radius]
 space.400   1rem  ────────────────► space.inset.md ─────────────────────────────────────────────► <Card> p-inset-md
                                     (no component token: Card padding uses semantic directly)

 Allowed reference directions        Emitted to CSS?     Visible to product code?
 L1 → L1 (brand slot → core hue)     no                  no
 L2 → L1, L2 → L2                    yes (resolved)      yes: Tailwind utilities + var()
 L3 → L2, L3 → L3                    yes (as var() refs) only via component props
```

## 1.4 How brand, mode and components interact

```text
                        ┌──────────── data-brand ────────────┐
                        │ default    │ brand-a    │ brand-b  │
     ┌──────────────────┼────────────┼────────────┼──────────┤
     │ data-theme=light │ default/L  │ brand-a/L  │ brand-b/L│   6 resolved semantic
     │ data-theme=dark  │ default/D  │ brand-a/D  │ brand-b/D│   sets, one CSS block each
     └──────────────────┴────────────┴────────────┴──────────┘
                     ×  data-density = comfortable | compact   (orthogonal: only space/size tokens)
                     ×  data-contrast = standard | more        (overlay: subset of color tokens)
                     ×  :lang(th)                              (overlay: line-height, letter-spacing)

 Cascade used to build one cell, e.g. brand-a/dark:
   1 primitives/*.tokens.json                    core palette, scales
   2 brands/brand-a/primitives.tokens.json       fills color.brand.*, font.family.brand.*
   3 semantic/base.tokens.json                   typography, space, radius, motion, layer
   4 semantic/dark.tokens.json                   colors + elevation for dark
   5 components/*.tokens.json                    button.*, input.*, …
   6 brands/brand-a/theme.tokens.json            brand overrides (any mode)
   7 brands/brand-a/theme.dark.tokens.json       brand overrides (dark only), optional

 <Button variant="primary">   reads   var(--wds-button-primary-background-default)
                                 →    var(--wds-color-action-primary-default)
                                 →    #2dd4bf  (resolved for brand-a/dark at build time)
 The component never knows which brand or mode is active.
```

## 1.5 Architectural decisions (ADR summary)

Each row becomes a full ADR in `docs/adr/` (template in [02-repository-structure.md](02-repository-structure.md)).

| # | Decision | Rationale | Alternatives rejected |
|---|---|---|---|
| ADR-001 | **DTCG JSON is the only source of truth.** Figma Variables mirror the tokens; they don't own them. | Code review, versioning, CI validation and multi-platform output all need a text file. Designers still edit through Tokens Studio or Figma sync, which opens a PR. | Figma as source: no review, no CI, plan-dependent API. |
| ADR-002 | **Three layers with enforced directions** (L1←L2←L3), checked by `token-lint`. | Products bind to *intent*, so brand and mode swaps never touch product code. | Two layers (primitive + semantic): no per-component brand overrides. Four or more layers: sprawl. |
| ADR-003 | **Primitives are never emitted** as CSS variables or Tailwind classes. | Makes "products never use primitives" true by construction, not just by lint. | Emitting everything with a lint rule: easy to bypass. |
| ADR-004 | **Brand slots.** Semantic tokens reference `color.brand.{primary,accent,neutral}.*` and `font.family.brand.*`, and each brand fills the same slots. | One semantic light file and one dark file serve every brand. Most brands need **zero** semantic overrides. | A full semantic file per brand × mode: 2N files that drift apart. |
| ADR-005 | **Brand theme mapping may only override existing tokens**, never invent new ones. | Brands can't create a private API that components don't know about. | Free-form brand files: token sprawl, broken components. |
| ADR-006 | **Feedback colors (success/warning/danger/info) use core hues, not brand slots.** | "Red means error" has to hold across products. Brands may override only after a design-system review. | Brand-tinted feedback: meaning drifts and contrast regresses. |
| ADR-007 | **Runtime theming through data attributes plus CSS custom properties**, with every brand × mode combination pre-resolved at build time. | No JS in the paint path, theme scopes can nest, and it works with SSR and React Server Components. | CSS-in-JS ThemeProvider: runtime cost, RSC friction. Build-time-only themes: no in-app switching. |
| ADR-008 | **Tailwind v4 CSS-first `@theme inline`**, generated from tokens. The default palette, spacing and radius are reset. | Products only get utilities that map to semantic tokens (`bg-surface-card`, `p-inset-md`). | Tailwind defaults plus lint: `bg-blue-600` would still compile. |
| ADR-009 | **shadcn/ui is the source; `@pongpakbn/ui` is the distribution.** Core components are owned, versioned and imported, not copied into products. A private shadcn *registry* hosts copy-and-adapt **patterns/blocks**. | Fixes reach every product with one version bump, while products keep copy-paste freedom for compositions. | Each product runs the shadcn CLI: N divergent Buttons. |
| ADR-010 | **Fixed versioning** for core `@pongpakbn/*` packages. Brand packages version independently and declare a peer range on `@pongpakbn/tokens`. | Removes the "which ui works with which tokens" matrix. Brands are owned and released by products. | Independent versions everywhere: compatibility hell. |
| ADR-011 | **Contrast is a build gate.** Every declared fg/bg pair is checked in every theme. | A new brand can't ship an inaccessible palette. See the working validator in `tools/token-lint/`. | Manual audits: always late. |
| ADR-012 | **Thai is a first-class script**: a locale token overlay (`:lang(th)`) for line-height and letter-spacing, Thai-capable font stacks in every brand, and `Intl` formatting in `@pongpakbn/i18n`. | Thai clips at Latin line-heights and breaks with letter-spacing. Fixing this late means touching every component. | Fix per product: inconsistent and forgotten. |
| ADR-013 | **The DS owns no business logic and no product copy.** Components take labels via props, and DS-internal strings ship in `@pongpakbn/i18n` (th/en). | Clear ownership boundary. The DS doesn't depend on a product's i18n library. | DS imports i18next: version coupling. |
| ADR-014 | **Native support at the token level only (for now).** Style Dictionary emits per-theme JSON, Swift and Compose; native components implement the same *contracts*. | React components don't port to native. Shared tokens and contracts give ~80% of the consistency for ~10% of the cost. | React Native Web everywhere: compromises web a11y and performance. |

## 1.6 Risks, trade-offs and mitigations

| Risk / trade-off | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **Semantic token sprawl.** Every request becomes a token. | API bloat, inconsistent usage | High | Token RFC with a 3-consumer rule (see [08-governance](08-governance.md)), unused-token report in CI, quarterly prune. |
| **Brand needs exceed the slot model** (e.g. a brand wants a gradient primary). | Pressure to fork | Medium | Escalation path: (1) brand override, (2) new component token, (3) new slot added to *all* brands with defaults. Never a fork. |
| **Products bypass the system** with arbitrary Tailwind values, inline styles or their own CSS. | Visual drift, broken dark mode | High | Tailwind reset (ADR-008), `@pongpakbn/eslint-plugin` (`no-arbitrary-values`, `no-raw-color`, `no-primitive-var`), stylelint, CODEOWNERS on brand folders, a drift dashboard. |
| **CSS size grows** with brands × modes × contrast. | Slower first paint | Low–Med | Each app ships only its own brand's CSS. Measured: `base.css` + `brand-a.css` + `locale-th.css` = **3.9 KB gzipped** (light and dark). `all-brands.css` (4.8 KB gz) is for Storybook only. High-contrast overlays will add roughly 0.5 KB per brand. |
| **Pre-resolved values mean no runtime "custom brand color"** (e.g. tenant-picked hex). | White-label limits | Low | If needed later: a runtime brand generator writes a `<style>` block with the same variable names, validated by the same contrast function shipped in `@pongpakbn/utils`. |
| **Thai font weight** (Noto Sans Thai/IBM Plex Thai ≈ 30–90 KB per weight). | LCP on mobile | Medium | `unicode-range` subsetting, preload only regular and semibold, `font-display: swap` with `size-adjust` fallback metrics. |
| **Figma ↔ code drift.** | Designers spec values that don't exist | Medium | One-way export from code to Figma Variables on every release. Designer edits go through a Tokens Studio PR, never by hand. |
| **shadcn upstream changes** | Merge pain | Medium | `@pongpakbn/ui` owns its fork. Track upstream monthly and cherry-pick fixes. Radix version pinned in one place. |
| **Visual regression cost** (stories × every theme). | CI time | Medium | Snapshot the full matrix only for stories tagged `visual:matrix`. Everything else runs default/light plus brand-b/dark (the most divergent pair). |
| **Over-rigid governance slows product teams** | Shadow components | Medium | 2-business-day SLA for token RFCs. "Incubating" tier lets product components live in the product before promotion. |
