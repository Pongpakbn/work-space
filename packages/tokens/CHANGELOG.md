# @pongpakbn/tokens

## 0.24.0

### Minor Changes

- d583828: BREAKING: removed what no app used. `@pongpakbn/ui` no longer exports `Navigation` or `Stepper`; `@pongpakbn/tokens` no longer ships `./native/*` (JSON, Swift, Compose); `@pongpakbn/workspace-kit` no longer has `wds-init` or `initProject`, and `wds-check` now requires `@pongpakbn/eslint-plugin`. The source of `app-core`, `tsconfig`, `prettier-config` and `eslint-config` is removed; published versions stay installable.

### Patch Changes

- 6355f82: Navigation: the current and hovered items are visible on the inset frame (the current item had the same colour as the frame in dark mode, and hover in both modes). DataTable: the first column is no longer smaller than the others, phone rows are more compact, and `meta.rowActions` puts row actions beside the row title.

## 0.23.2

No changes in this release.

## 0.23.1

No changes in this release.

## 0.23.0

No changes in this release.

## 0.22.0

### Minor Changes

- 1df9d1a: Focus colour and the active tab marker are neutral by default: `color.focus.ring` and `color.control.border-focus` are gray (neutral 600 light, neutral 400 dark) instead of brand blue, and `color.nav.indicator` is black (neutral 950; neutral 50 in dark). All keep at least 3:1 contrast (checked in the token lint). Brands that want a colored focus ring can re-map these tokens.

## 0.21.0

### Minor Changes

- da6c82f: Badge: new `emphasis="tint"` (pale background, no border, vivid label; contrast checked) and a new `progress` tone (blue, for in-flight work such as "In Progress"). Tokens: `color.feedback.progress.*` and `color.label.progress.*` in light and dark.

## 0.20.0

### Minor Changes

- 4f88261: Modal is capped at the new `dialog.max-height` token (90svh) and only its body scrolls, with padding so focus rings are not clipped. In dark mode `color.surface.overlay` moves from neutral 900 to 800 so select lists, menus and dialogs stand apart from cards.

## 0.19.0

### Minor Changes

- 5306173: Controls follow the pointer by default: `size.control.md` is 36px and `sm` 32px under `@media (pointer: fine)`; on touch `md` stays 40px and `sm` rises from 32px to 40px. `data-density="compact"` still wins. Add `color.control.border-soft` and the opt-in `data-control-border="soft"` attribute (about 1.5:1, below WCAG 1.4.11, never applied under `data-contrast="more"`); the default control border stays at 3:1.
- 5306173: `DrawerContent` accepts `size` (`sm` 400px default, `md` 560px, `lg` 768px) for left/right drawers, backed by new `dialog.drawer-size.*` tokens.
- 5306173: A disabled `Select` showing its placeholder now uses the disabled text color instead of the placeholder color. Add the `nav.sidebar-group-gap` token (default `space.stack.md`, so no visual change) so a product can tighten the space between Sidebar groups without a CSS override.

## 0.18.0

### Minor Changes

- 6e78499: Consolidate to a single ReUI-based design system (`default` brand with Zinc light/dark surfaces, neutral primary/interactive states, and violet/emerald/amber/red bordered-tint status badges), remove the `mono` brand, remove the sidebar left indicator bar, add Cmd/Ctrl+B sidebar toggle, add borderless light/dark Progress and UsageMeter tracks, and add ReUI Badge (`dot`, `outline`, `xs`, `shape`), Alert (`outline`), and Button (`xs`) variants.

## 0.17.2

### Patch Changes

- fbb3a74: Align mono dark theme with Linear Docs graphite hierarchy (#08090a sunken sidebar, #0f1011 inset canvas, #161719 cards, #232326 subtle/tracks, #34343a borders, #f7f8f8/#d0d6e0/#8a8f98 text), switch inset SidebarFrame background from background-subtle to surface-sunken, and prevent unwanted line wrapping in sidebar and dropdown items.

## 0.17.1

### Patch Changes

- b677a31: Refine dark mode neutral ladder to cool charcoal (Linear-inspired), separate dark background.subtle from surface.card so progress tracks and subtle chips remain visible on cards, add a subtle track ring to Progress, and raise Thai caption/label-sm font size to 13px for legibility.

## 0.17.0

### Minor Changes

- e7ab21e: Central Workspace Platform hardening, accessibility/UX fixes, and standards tooling:

  - `@pongpakbn/auth`: enforce `config.access` in `/auth/token`, guard malformed JWT decoding, merge safe default `publicPaths` (`/auth`, `/wds-workspace.json`, `/api/health`), export `createAuthRouteHandler` catch-all helper, add hub token refresh, and fix form/dialog validation & error handling.
  - `@pongpakbn/ui`: fix P0/P1 crashes and accessibility issues across `AmountInput`, `Calendar`/`DatePicker`, `Textarea`/`Select`, `Combobox`, `CommandPalette`, `DataTable`, `Slider`, `Checkbox`/`Radio`/`Switch`, `Navigation`/`SidebarFrame`, `ActionMenu`, `FileDropzone`, `Toast`, `Chart`, `Progress`/`UsageMeter`, `Tooltip`, and `Button`.
  - `@pongpakbn/tokens`: add `@pongpakbn/tokens/preset/mono.css` single entrypoint, fix WCAG 1.4.11 secondary button border contrast, and scope density/contrast/lang resets.
  - `@pongpakbn/themes`, `@pongpakbn/icons`, `@pongpakbn/illustrations`, `@pongpakbn/cat-avatars`: harden `themeScript`/`cookieGetter`/`ThemeScope`, fix `aria-label` passthrough and `[data-motion="reduce"]`, and add `/* @__PURE__ */` tree-shaking annotations.
  - `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`: fix `cva()`/`tv()` traversal and `no-outline-none` multi-arg `cn()`, and add `no-custom-auth`, `no-emoji`, and `no-deep-import`.

- 03f3a81: Two brands: Refined Mono (`mono`) and Teal (`default`). Removed the unused `brand-a` and `brand-b` brands and the dead `color.brand.accent` slot. Refined Mono keeps monochrome chrome but restores semantic success and info colors, the 6-color chart palette, and a `#fafafa` light canvas. Tuned contrast: `mono.500` is `#6b6b6b`, `label.success.solid` and `label.warning.solid` use step 700, dark `text.primary` uses `neutral.100` to reduce halation, and dark `border.strong` uses `neutral.400`. Fonts: dropped IBM Plex Sans, IBM Plex Sans Thai, IBM Plex Mono, Prompt and Noto Sans Thai Looped; Inter, Noto Sans Thai and JetBrains Mono remain.

## 0.16.0

No changes in this release.

## 0.15.1

No changes in this release.

## 0.15.0

No changes in this release.

## 0.14.0

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

### Patch Changes

- 388d473: - `Toaster` takes `position` (`bottom-end` default, `top-end`, `top-center`, `bottom-center`). Toasts are easier to
  read: label-lg title, body-md description, a 20px icon, more padding and a tone stripe on the start edge.
  - `SegmentedControl` `subtle`: the selected segment has a `border-strong` border. Its fill alone was about 1.1:1
    (light) and 1.2:1 (dark) against the track, and its shadow does not show in dark mode (WCAG 1.4.11).
    Contrast pairs now check `border.strong` against `background.subtle` and `surface.overlay`.

## 0.11.0

### Patch Changes

- c3af9cf: Raise `layer.dropdown` from 100 to 500, the popover layer. Select, Combobox and DropdownMenu portal their lists to `<body>`, so inside a Modal (400, overlay 300) the list opened behind the dialog. Lists now open above the modal that holds them, like the DatePicker calendar already did. Toasts (600) and tooltips (700) stay above.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.1

No changes in this release.

## 0.3.0

### Minor Changes

- 6510629: Gaps found while migrating a real app:

  - **`color.label.{success,warning,danger,info}.{background,foreground,solid}`**: categorical chip/mark colours that stay coloured in every brand. The Mono brand turns `feedback.success` and `info` gray on purpose, so a label that must keep its meaning (a memory status, a tag) can't use them. 4 hues x 3 roles, contrast-gated in all 8 themes (foreground on its background, the page and the card at 4.5:1; solid marks at 3:1).
  - **`radius.container.xl`** (24px) for large hero surfaces such as a flashcard.
  - **`Slider`**: Radix slider (single value or a range) with a visible label or `aria-label`, `showValue`, `onValueCommit`; same control tokens as Switch.
  - **`Kbd`**: keyboard key / shortcut hint at the 12px caption size.
  - **`SegmentedControl`**: new `scrollable` prop for a row of short options (e.g. 6+ language codes); the track scrolls sideways instead of overflowing.
  - Docs: "Using the packages in a product" in the README (private GitHub Packages: token, `.npmrc`, CI, Vercel, which styles to import).

### Patch Changes

- 6510629: Polish found while migrating a real app:

  - **Tabs (`underline`)**: `TabsList` no longer shows a vertical scroll arrow. With `overflow-x-auto` the other axis computed to `auto`, and the 1px underline border made the list overflow by 1px. It now sets `overflow-y-hidden`.
  - **Type role utilities** (`text-heading-*`, `text-body-*`, …): `font-weight` now reads `--tw-font-weight` first, so an explicit `font-normal` / `font-bold` class overrides the role's weight regardless of CSS order (where those utilities exist, i.e. with `theme-compat.css`). The strict `theme.css` is unchanged: it still has no `font-*` weight utilities.
  - **Drawer**: edges are positioned with individual `top-0 bottom-0 end-0` (and `start-0`) instead of `inset-y-0` / `inset-x-0`, so a consumer class such as `top-auto bottom-4` merges in `cn()` without needing `!important`.
  - **Icons**: +10 icons: `book-open`, `cards`, `list`, `grid`, `flag`, `play`, `maximize`, `lightbulb`, `keyboard`, `refresh-cw` (89 total).

## 0.2.0

### Minor Changes

- ba4b93e: Batch 5: Stack/Inline/Grid/Container, Combobox, Chart, DataTable, DatePicker (พ.ศ.), Stepper; `data-density="compact"` and `data-contrast="more"` overlays; card/badge/control/nav/table component tokens; `theme-compat.css`; self-hosted Thai-subset fonts (`@pongpakbn/fonts`); ESLint plugin and Stylelint config.

### Patch Changes

- e0bfb31: Tabs `pill`: the active tab now uses the `nav.item-background-active` / `nav.item-foreground-active` tokens instead of `action.primary.subtle`, and the `mono` brand's `nav.item-background-active` is stronger (neutral.200 light, neutral.700 dark). Before, the selected pill was nearly the same as the surface in `mono`, so only the text colour showed the active tab.
