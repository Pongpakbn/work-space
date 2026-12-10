# 03 — Token architecture

All example files referenced here are real, validated DTCG files in this repo. `node tools/token-lint/validate.mjs` resolves them across 4 brands × 2 modes and checks 84 contrast pairs per theme (672 checks, all passing). The full generated matrix is in [`tools/token-lint/out/contrast-matrix.md`](../../tools/token-lint/out/contrast-matrix.md), and every resolved color is in [`resolved-semantic-colors.md`](../../tools/token-lint/out/resolved-semantic-colors.md).

## 3.1 Layer 1 — Primitive tokens

**Rules:** raw values only, or references to other primitives (brand slots → core hues). Names describe *what the value is*, never *where it is used*. Never emitted to CSS or Tailwind (the one exception is `breakpoint.*`, see below).

| Group | Naming pattern | Scale / values | Notes |
|---|---|---|---|
| Color, core hues | `color.{hue}.{50…950}` | gray, slate, blue, teal, violet, green, amber, orange, red. 11 steps each. `color.blue.600 = #2563eb` | Hue name, never a role. Steps follow perceptual lightness, so 600 on white is roughly the AA threshold for most hues. |
| Color, absolutes | `color.white`, `color.black` | `#ffffff`, `#000000` | |
| Color, alpha | `color.alpha.{black\|white}.{pct}` | `color.alpha.black.40 = #00000066` | State layers, scrims, shadows. |
| Color, **brand slots** | `color.brand.{primary\|accent}.{50…950}`, `color.brand.neutral.{0,50…950}` | Default: blue / violet / gray. Brand A: teal / orange / slate. Brand B: violet / amber / gray. Mono: true neutral `color.mono` in every slot | Defined per brand in `packages/brands/<brand>/tokens/primitives.tokens.json`. The **default brand defines the slot set.** |
| Font family | `font.family.{name}`, `font.family.brand.{body\|display\|mono}` | `["Inter", "Noto Sans Thai", "system-ui", …, "Leelawadee UI", "Thonburi", "sans-serif"]` | Brand stacks live in the brand file (DTCG `fontFamily` arrays can't hold references). |
| Font size | `font.size.{100…1000}` | 12, 14, **16**, 18, 20, 24, 30, 36, 48, 60 px (stored as rem) | Step 300 = 16px body baseline. Inputs never go below 16px. |
| Font weight | `font.weight.{regular\|medium\|semibold\|bold}` | 400 / 500 / 600 / 700 | Named, not numeric, so a brand font without a 500 maps cleanly. |
| Line height | `font.line-height.{110…175}` | 1.1, 1.25, 1.4, 1.5, 1.6, 1.75 | Name = value × 100. |
| Letter spacing | `font.letter-spacing.{tight\|normal\|wide}` | -0.02em / 0 / 0.04em | Forced to 0 under `:lang(th)`. |
| Spacing | `space.{0…2400}` | 0, 1, 2, **4**, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px | Name = px ÷ 4 × 100, so half-steps (150) can be inserted without renaming. |
| Sizing | `size.{300…3000}`, `size.container.{sm…xl}` | 12…120px. 44px (`size.1100`) = touch target. Containers 640–1280 | Same step logic as space. |
| Radius | `radius.{none,100…1200,full}` | 0, 2, 4, 6, 8, 12, 16, 24 px, 9999px | |
| Border width | `border-width.{0,100,200,400}` | 0, 1, 2, 4 px | |
| Shadow | `shadow.{100,200,300}`, `shadow.{n}-strong` | Layered DTCG shadow arrays built from `color.alpha.black.*` | `-strong` variants for dark surfaces. |
| Z-index | `zindex.{0…700}` | 0, 100 … 700 | Steps of 100 leave room. |
| Motion, duration | `duration.{0,100,150,200,300,500}` | ms | |
| Motion, easing | `easing.{linear\|standard\|decelerate\|accelerate}` | `[0.2,0,0,1]`, `[0,0,0,1]`, `[0.3,0,1,1]` | DTCG `cubicBezier`. |
| Opacity | `opacity.{0,40,64,100}` | 0 … 1 | |
| Breakpoints | `breakpoint.{sm\|md\|lg\|xl\|2xl}` | 640 / 768 / 1024 / 1280 / 1536 px (rem) | **Only primitive exposed to products**, as Tailwind `sm:`…`2xl:` variants, because media queries can't read `var()`. |

Files: [color](../../packages/tokens/src/primitives/color.tokens.json) · [typography](../../packages/tokens/src/primitives/typography.tokens.json) · [spacing](../../packages/tokens/src/primitives/spacing.tokens.json) · [shape](../../packages/tokens/src/primitives/shape.tokens.json) · [system](../../packages/tokens/src/primitives/system.tokens.json)

## 3.2 Layer 2 — Semantic tokens (the contract)

**Rules:** names describe *purpose*. May reference primitives (including brand slots) or other semantic tokens. Theme-aware: color and elevation live in `light`/`dark` files with **identical key sets**, and everything else lives in `base`. This layer is the public API products code against.

### Color groups

| Group | Tokens | Light (default brand) | Dark (default brand) | Usage rule |
|---|---|---|---|---|
| **Text** | `color.text.{primary, secondary, muted, disabled, inverse, link, link-hover, brand}` | `primary` = neutral.900 `#111827` | neutral.50 `#f9fafb` | `muted` only on canvas, card or overlay. Never on `background.subtle`. |
| **Background** | `color.background.{canvas, subtle, inverse, brand-subtle}` | `canvas` = neutral.50 | neutral.950 | Page-level fills behind surfaces. |
| **Surface** | `color.surface.{card, raised, sunken, overlay, inverse}` | `card` = white | neutral.900 | Dark: surfaces get *lighter* as they rise (`raised` = 800). |
| **Border** | `color.border.{subtle, default, strong, inverse}` | `strong` = neutral.500 | neutral.500 | `subtle`/`default` are decorative. Use `strong` when the border is the only affordance (≥3:1). |
| **Interactive states** | `color.interactive.{hover, pressed, selected, selected-hover, selected-foreground}` | `hover` = black 4% | white 8% | Translucent state layers work on any surface. |
| **Action / primary** | `color.action.primary.{default, hover, pressed, foreground, subtle, subtle-hover, subtle-foreground}` | `default` = primary.600 `#2563eb` | primary.400 `#60a5fa`, dark foreground | Brand A light overrides to primary.700 (teal-600 + white = 3.74:1 ✗). |
| **Action / secondary** | `color.action.secondary.{default, hover, pressed, foreground, border}` | white / neutral.900 | neutral.900 / neutral.50 | Outline/neutral buttons. |
| **Action / danger** | `color.action.danger.{default, hover, pressed, foreground}` | red.600 + white | red.400 + gray.950 | Destructive actions only. |
| **Success / Warning / Danger / Info** | `color.feedback.{success\|warning\|danger\|info}.{background, border, foreground, icon, solid, on-solid}` | success: green.50 / 200 / 800 / 700 / 700 / white | green.950 / 800 / 200 / 400 / 400 / gray.950 | **Core hues, not brand slots** (ADR-006). `solid` is for badges, `background` for alerts. |
| **Label colours** | `color.label.{success\|warning\|danger\|info}.{background, foreground, solid}` | green / amber / red / blue: 100 / 800 / 600 | 950 / 300 / 400 | Same four meanings as `feedback`, but **never neutralised by a brand**: Mono turns `feedback.success` and `info` gray on purpose. Use `label.*` for categorical chips, tags and marks that must stay coloured (a memory status, a result); keep `feedback.*` for system messages. `background`+`foreground` = soft chip, `solid` = bar/dot. |
| **Disabled** | `color.disabled.{background, foreground, border}` | neutral.100 / 400 / 200 | neutral.800 / 600 / 700 | Exempt from contrast, but must still look distinct from enabled. |
| **Focus** | `color.focus.{ring, ring-offset}` | primary.600 / white | primary.400 / neutral.950 | Ring ≥3:1 against offset and adjacent surfaces (checked). |
| **Overlay** | `color.overlay.scrim` | black 40% | black 64% | Behind Modal and Drawer. |
| **Form controls** | `color.control.{background, background-hover, border, border-hover, border-focus, border-invalid, checked, checked-foreground, placeholder, track, thumb}` | `border` = neutral.500 (4.8:1) | neutral.500 (3.56:1 on card) | Control borders meet 1.4.11 (3:1). Placeholder meets 4.5:1. |
| **Navigation** | `color.nav.{background, border, item-foreground, item-foreground-active, item-background-hover, item-background-active, indicator}` | white / primary.700 active | neutral.900 / primary.300 active | Brand B dark remaps `nav.background` to primary.950. |
| **Charts** | `color.chart.categorical.{1…6}`, `color.chart.sequential.{1…5}` | blue.600, orange.600, teal.600, violet.600, amber.700, slate.500 | the 400/300 steps | Max 6 categories. Each ≥3:1 vs card. Sequential follows the brand. |
| **Data visualization** | `color.chart.{positive, negative, neutral, grid, axis, label}` | green.600 / red.600 / neutral.500 / 200 / 500 / 600 | green.400 / red.400 / … | Up/down semantics. Always paired with ▲▼ or a sign. |

### Non-color groups (`semantic/base.tokens.json`)

| Group | Tokens | Value (default) | Brand-overridable? |
|---|---|---|---|
| **Elevation** | `elevation.{raised, overlay, modal}` | `shadow.100/200/300` (light), `-strong` (dark) | rarely |
| **Typography** | `typography.{display.lg/md, heading.xl/lg/md/sm, body.lg/md/sm, label.lg/md/sm, caption, code}` (DTCG composite) | `body.md` = 16px / 400 / 1.5 (th: 1.75) | via `typography.family.*` |
| Font roles | `typography.family.{body, display, mono}` | → `font.family.brand.*` | yes (Brand B remaps `display`) |
| **Spacing** | `space.inset.{xs…xl}`, `space.stack.{xs…xl}`, `space.inline.{xs…lg}`, `space.layout.{gutter, gutter-wide, section}` | `inset.md` = 16px, `stack.md` = 16px, `inline.md` = 12px | density overlay only |
| **Sizing** | `size.control.{sm,md,lg}`, `size.icon.{sm,md,lg}`, `size.touch-target`, `size.container.{prose,content}` | 32 / 40 / 48px; icons 16 / 20 / 24; touch 44 | density overlay only |
| **Radius** | `radius.control.{sm,md,lg}`, `radius.container.{sm,md,lg}`, `radius.pill` | 6 / 8 / 8 px; 8 / 12 / 16 px | **yes**: Brand A 4px, Brand B 12px |
| **Border** | `border.width.{default, strong, focus}`, `focus.offset` | 1 / 2 / 2 px; 2px | no |
| **Motion** | `motion.duration.{instant, fast, moderate, slow, deliberate}`, `motion.easing.{standard, enter, exit}` | 0 / 100 / 200 / 300 / 500 ms | no (reduced-motion overlay) |
| **Layering** | `layer.{base, sticky, overlay, modal, popover, dropdown, toast, tooltip}` | 0, 200, 300, 400, 500, 500, 600, 700 (dropdown shares the popover layer so lists open above modals) | no |
| Opacity | `opacity.disabled` | 0.4 (imagery only) | no |

Files: [base](../../packages/tokens/src/semantic/base.tokens.json) · [light](../../packages/tokens/src/semantic/light.tokens.json) · [dark](../../packages/tokens/src/semantic/dark.tokens.json) · [locale-th](../../packages/tokens/src/semantic/locale-th.tokens.json)

## 3.3 Layer 3 — Component tokens

**Policy:** a component token exists only if at least one of these is true:
1. **A brand needs to change it independently** of the semantic token it maps to (Brand B wants pill buttons without making every control a pill).
2. **Several components must move together** as a family (all text-entry controls share height, padding and radius).
3. **The value is a component-specific composition** that would otherwise be repeated (Table row height per density).

Otherwise the component uses semantic tokens directly. Component tokens reference **semantic tokens only** (token-lint rejects primitive references; verified by negative test).

| Token file | Components | Tokens (abridged) | Justification |
|---|---|---|---|
| `button.tokens.json` (built) [example](../../packages/tokens/src/components/button.tokens.json) | Button, IconButton | `button.{primary,secondary,ghost,danger,disabled}.{background.*, foreground, border}`, `button.radius`, `.height.{sm,md,lg}`, `.padding-inline.*`, `.label.*`, `.gap` | Rule 1 (shape and weight differ by brand) and rule 2 (IconButton shares it) |
| `control.tokens.json` (planned) | Input, Textarea, Select, Combobox, DatePicker, AmountInput | `control.height.{sm,md,lg}`, `control.padding-inline`, `control.radius`, `control.border-width`, `control.label.typography` | Rule 2: six components must always match |
| `card.tokens.json` (planned) | Card, ListItem (grouped) | `card.padding`, `card.radius`, `card.elevation`, `card.border` | Rule 1: brands choose flat-with-border vs shadow cards |
| `badge.tokens.json` (planned) | Badge, Tag | `badge.radius`, `badge.height`, `badge.padding-inline`, `badge.label` | Rule 1: square vs pill per brand |
| `dialog.tokens.json` (built) | Modal, Drawer | `dialog.radius`, `dialog.padding`, `dialog.max-width.{sm,md,lg}`, `dialog.scrim` | Rule 2 plus mobile bottom-sheet radius |
| `nav.tokens.json` (planned) | Navigation, Sidebar, BottomNavigation | `nav.item.height`, `nav.item.radius`, `nav.indicator.thickness`, `nav.sidebar.width.{expanded,collapsed}` | Rule 2 |
| `table.tokens.json` (planned) | Table | `table.row.height.{comfortable,compact}`, `table.cell.padding-inline`, `table.header.background` | Rule 3 |

**Deliberately *no* component tokens:** Checkbox, Radio, Switch (they use `color.control.*` directly), Tabs, Tooltip and Toast (`surface.inverse`), Popover (`surface.overlay` + `elevation.overlay`), Alert (`feedback.*`), Progress, Skeleton, Chart (`chart.*`), Empty/Loading/Error states. Add one only when a brand files a concrete request that meets the policy.

## 3.4 Naming convention

```text
[category].[concept].[role].[variant].[state]
   │          │        │       │        └─ default | hover | pressed | focus | disabled | selected | invalid
   │          │        │       └────────── scale or flavor: sm/md/lg, subtle, strong, 1…6
   │          │        └────────────────── what it paints: background | foreground | border | icon | ring
   │          └─────────────────────────── purpose: text, surface, action.primary, feedback.danger, inset
   └────────────────────────────────────── color | space | size | radius | typography | elevation | motion | layer
                                            (component tokens replace category with the component name)
```

| Example | category | concept | role | variant | state |
|---|---|---|---|---|---|
| `color.text.primary` | color | text | — | primary | — |
| `color.action.primary.hover` | color | action | — | primary | hover |
| `color.feedback.danger.background` | color | feedback | background | danger | — |
| `space.inset.md` | space | inset | — | md | — |
| `radius.control.md` | radius | control | — | md | — |
| `button.primary.background.hover` | *button* | — | background | primary | hover |

Segments are omitted, never reordered. Rendered names are kebab-case dotted paths: `color.text.link-hover` → `--wds-color-text-link-hover` → Tailwind `text-text-link-hover`.

**Why it works:** the path reads from broad to narrow, so related tokens sort together in files, Figma and autocomplete. It maps mechanically to CSS variables, Tailwind classes and TypeScript keys, with no manual alias table. The category tells you the DTCG `$type`.

**Avoiding ambiguous names:**

| Avoid | Use | Why |
|---|---|---|
| `color.primary` | `color.action.primary.default` or `color.text.primary` | "Primary" what? Text, action and brand are different decisions. |
| `color.blue` in semantic | `color.feedback.info.solid` | Hue names belong only in primitives. |
| `color.text.dark` | `color.text.primary` | "Dark" inverts meaning in dark mode. |
| `color.card-bg-hover-2` | `color.interactive.hover` over `surface.card` | No numbered variants of a role. Compose state layers instead. |
| `space.16` in semantic | `space.inset.md` | Semantic spacing names the relationship, not the amount. |
| `button.primary.color` | `button.primary.foreground` | `color` is a category, not a role. |

**Preventing sprawl:**
1. **Closed vocabularies.** Allowed concepts, roles, variants and states go in `tools/token-lint/vocabulary.json` (Phase 1 deliverable, not yet in the prototype), and token-lint fails on unknown segments. Adding a word is a governed change.
2. **Brand files can't invent tokens** (enforced, ADR-005).
3. **Three-consumer rule** for new semantic tokens (governance §8.11).
4. **Unused-token report**: `tools/usage-scanner` flags semantic or component tokens with zero references in `packages/ui` and `apps/*` for two releases, and they become deprecation candidates.
5. **Budget.** Soft cap of ~200 semantic color tokens. Today: 181 semantic tokens of all types.

**Naming a new token, step by step:** (1) pick the category from `$type`, (2) find the closest existing concept, which usually exists already, (3) name the role by what it paints, (4) add variant and state only if a sibling needs to differ, (5) check the light and dark files both get it, (6) add contrast pairs.

## 3.5 W3C DTCG format conventions

| Convention | Example | Note |
|---|---|---|
| Files end in `.tokens.json` | `light.tokens.json` | Recommended DTCG extension. Tooling globs on it. |
| `$value` holds the value | `"$value": "#2563eb"` | |
| `$type` is set on the **group** when uniform | `"color": { "$type": "color", … }` | Inherited by children. Composites set it per token. |
| `$description` on anything non-obvious | `"$description": "Meets 4.5:1 on canvas/card only."` | Shown in Storybook docs and Figma. |
| References use curly braces | `"{color.brand.primary.600}"` | Whole-value aliases. Composites may alias per property. |
| Theme overrides = **same path, later file** | `brand-a/theme.light.tokens.json` redefines `color.action.primary.default` | Cascade order in [01-overview §1.4](01-overview.md#14-how-brand-mode-and-components-interact). |
| Colors as hex strings (incl. 8-digit alpha) | `"#00000066"` | The 2025 DTCG stable spec also allows `{ colorSpace, components }` objects. We'll migrate once Style Dictionary and Figma sync support both ends. |
| Dimensions as strings with unit | `"0.25rem"` | Same migration note (`{ value, unit }`). |

### Example files (complete, validated)

| Requested example | File |
|---|---|
| Primitive color tokens | [`packages/tokens/src/primitives/color.tokens.json`](../../packages/tokens/src/primitives/color.tokens.json) |
| Primitive typography tokens | [`packages/tokens/src/primitives/typography.tokens.json`](../../packages/tokens/src/primitives/typography.tokens.json) |
| Primitive spacing tokens | [`packages/tokens/src/primitives/spacing.tokens.json`](../../packages/tokens/src/primitives/spacing.tokens.json) |
| Semantic light theme | [`packages/tokens/src/semantic/light.tokens.json`](../../packages/tokens/src/semantic/light.tokens.json) |
| Semantic dark theme | [`packages/tokens/src/semantic/dark.tokens.json`](../../packages/tokens/src/semantic/dark.tokens.json) |
| Brand A theme | [`brand-a/tokens/primitives.tokens.json`](../../packages/brands/brand-a/tokens/primitives.tokens.json) + [`theme.tokens.json`](../../packages/brands/brand-a/tokens/theme.tokens.json) + [`theme.light.tokens.json`](../../packages/brands/brand-a/tokens/theme.light.tokens.json) |
| Brand B theme | [`brand-b/tokens/primitives.tokens.json`](../../packages/brands/brand-b/tokens/primitives.tokens.json) + [`theme.tokens.json`](../../packages/brands/brand-b/tokens/theme.tokens.json) + [`theme.dark.tokens.json`](../../packages/brands/brand-b/tokens/theme.dark.tokens.json) |
| Button component tokens | [`packages/tokens/src/components/button.tokens.json`](../../packages/tokens/src/components/button.tokens.json) |

Excerpt showing all three layers and a brand override converging on one value:

```jsonc
// L1  primitives/color.tokens.json
{ "color": { "$type": "color", "teal": { "700": { "$value": "#0f766e" } } } }

// L1  brands/brand-a/tokens/primitives.tokens.json   (brand slot → core hue)
{ "color": { "$type": "color", "brand": { "primary": { "700": { "$value": "{color.teal.700}" } } } } }

// L2  semantic/light.tokens.json                       (default decision)
{ "color": { "$type": "color", "action": { "primary": {
  "default": { "$value": "{color.brand.primary.600}" } } } } }

// L2  brands/brand-a/tokens/theme.light.tokens.json    (brand override: same path, later in cascade)
{ "color": { "$type": "color", "action": { "primary": {
  "default": { "$value": "{color.brand.primary.700}",
               "$description": "teal-600 + white = 3.74:1 fails AA; shift one step" } } } } }

// L3  components/button.tokens.json
{ "button": { "primary": { "$type": "color", "background": {
  "default": { "$value": "{color.action.primary.default}" } } } } }

// Result for [data-brand="brand-a"][data-theme="light"]:
//   --wds-color-action-primary-default: #0f766e;
//   --wds-button-primary-background-default: var(--wds-color-action-primary-default);
```
