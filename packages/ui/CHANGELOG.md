# @pongpakbn/ui

## 0.24.0

### Minor Changes

- 6355f82: Navigation: the current and hovered items are visible on the inset frame (the current item had the same colour as the frame in dark mode, and hover in both modes). DataTable: the first column is no longer smaller than the others, phone rows are more compact, and `meta.rowActions` puts row actions beside the row title.
- d583828: BREAKING: removed what no app used. `@pongpakbn/ui` no longer exports `Navigation` or `Stepper`; `@pongpakbn/tokens` no longer ships `./native/*` (JSON, Swift, Compose); `@pongpakbn/workspace-kit` no longer has `wds-init` or `initProject`, and `wds-check` now requires `@pongpakbn/eslint-plugin`. The source of `app-core`, `tsconfig`, `prettier-config` and `eslint-config` is removed; published versions stay installable.

### Patch Changes

- Updated dependencies [6355f82]
- Updated dependencies [d583828]
  - @pongpakbn/tokens@0.24.0
  - @pongpakbn/icons@0.24.0

## 0.23.2

### Patch Changes

- 1ea690f: `DataTableToolbar`: each filter dropdown has a set width from `sm` up (12rem) instead of filling the row, so the filters sit in line with the search field; on phones they stay full width.
- @pongpakbn/icons@0.23.2
  - @pongpakbn/tokens@0.23.2

## 0.23.1

### Patch Changes

- 81efa60: `DataTableToolbar`: the filter dropdowns sit in the same row as the search field and actions from `sm` up (they were grouped in a block that wrapped onto its own lines).
- @pongpakbn/icons@0.23.1
  - @pongpakbn/tokens@0.23.1

## 0.23.0

### Minor Changes

- c9297ce: `Checkbox` takes `labelHidden` (name kept for assistive tech, label not drawn). `DataTableToolbar` takes `activeFilters` (removable tags), `onResetFilters` and `foldFilters` (dropdowns fold behind a Filters button on narrow screens). `ModalCancel` / `DrawerCancel` (`DialogCancel`) close a dialog the way the corner close button does, so a Cancel button also asks before discarding while the content is `dirty`.
- c9297ce: New `StatCard` and `StatGrid` (summary-number card and its grid), `PageHeader` (page h1, description, action, back link, tabs), `ConfirmDialog` (async-aware yes/no dialog that locks while running and keeps the error visible), and `ModalForm` / `DrawerForm` (scrolling fields with a pinned footer inside one form).

### Patch Changes

- @pongpakbn/icons@0.23.0
  - @pongpakbn/tokens@0.23.0

## 0.22.0

### Patch Changes

- Updated dependencies [1df9d1a]
  - @pongpakbn/tokens@0.22.0
  - @pongpakbn/icons@0.22.0

## 0.21.0

### Minor Changes

- da6c82f: Badge: new `emphasis="tint"` (pale background, no border, vivid label; contrast checked) and a new `progress` tone (blue, for in-flight work such as "In Progress"). Tokens: `color.feedback.progress.*` and `color.label.progress.*` in light and dark.

### Patch Changes

- 423a11d: Breadcrumb: ancestors no longer cap at a third of the list width, which cut short labels (for example "รายการ" shown as "ราย…") when the breadcrumb sat in a shrink-wrapped header slot.
- Updated dependencies [da6c82f]
  - @pongpakbn/tokens@0.21.0
  - @pongpakbn/icons@0.21.0

## 0.20.0

### Minor Changes

- 4f88261: Modal is capped at the new `dialog.max-height` token (90svh) and only its body scrolls, with padding so focus rings are not clipped. In dark mode `color.surface.overlay` moves from neutral 900 to 800 so select lists, menus and dialogs stand apart from cards.

### Patch Changes

- Updated dependencies [4f88261]
  - @pongpakbn/tokens@0.20.0
  - @pongpakbn/icons@0.20.0

## 0.19.0

### Minor Changes

- 5306173: Add `Breadcrumb` (`items`, `linkAs`, `label`): a named `nav` with an ordered list, the last item `aria-current="page"` and not a link, truncating labels, and a localized landmark name.
- 5306173: Add `DataTableToolbar` (search with a clear button, named filter dropdowns, actions slot) and `fixedWeeks` on `Calendar`, `DatePicker` and `DateRangePicker` to always draw six week rows.
- 5306173: `ModalContent` and `DrawerContent` accept `dirty` and `onDiscard`: while `dirty`, Esc, an outside click and the built-in close button ask "Discard unsaved changes?" first.
- 5306173: `DrawerContent` accepts `size` (`sm` 400px default, `md` 560px, `lg` 768px) for left/right drawers, backed by new `dialog.drawer-size.*` tokens.
- 5306173: `SidebarInsetHeader` gains `leading` (after the trigger, for a Breadcrumb), `trailing` (after the actions) and `divider`. `SidebarTrigger` now changes its icon with the state (panel-left-close while the sidebar or drawer is shown, panel-left-open while hidden; it was always the menu icon) and accepts `icon`, `iconOpen` and `iconClosed`.
- 5306173: `TableHead` accepts `sortDirection` (`none`, `asc`, `desc`) and `onSort`: it sets `aria-sort`, draws the up/down icon and becomes a keyboard-operable button with a screen-reader hint. `Table` stays server-component safe.
- 5306173: Add `ThemeToggle` (sun/moon `IconButton`, controlled with `value`/`onChange`) and `useResolvedTheme()` (SSR-safe), and `Disclosure` (Radix Collapsible with a chevron).

### Patch Changes

- 5306173: A disabled `Select` showing its placeholder now uses the disabled text color instead of the placeholder color. Add the `nav.sidebar-group-gap` token (default `space.stack.md`, so no visual change) so a product can tighten the space between Sidebar groups without a CSS override.
- 5306173: Tabs: draw the keyboard focus ring inside the trigger (negative outline offset) so the scrolling tab list no longer clips it. The ring still shows only for `:focus-visible`.
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
  - @pongpakbn/icons@0.19.0
  - @pongpakbn/tokens@0.19.0

## 0.18.0

### Minor Changes

- 6e78499: Consolidate to a single ReUI-based design system (`default` brand with Zinc light/dark surfaces, neutral primary/interactive states, and violet/emerald/amber/red bordered-tint status badges), remove the `mono` brand, remove the sidebar left indicator bar, add Cmd/Ctrl+B sidebar toggle, add borderless light/dark Progress and UsageMeter tracks, and add ReUI Badge (`dot`, `outline`, `xs`, `shape`), Alert (`outline`), and Button (`xs`) variants.

### Patch Changes

- Updated dependencies [6e78499]
  - @pongpakbn/tokens@0.18.0
  - @pongpakbn/icons@0.18.0

## 0.17.2

### Patch Changes

- fbb3a74: Align mono dark theme with Linear Docs graphite hierarchy (#08090a sunken sidebar, #0f1011 inset canvas, #161719 cards, #232326 subtle/tracks, #34343a borders, #f7f8f8/#d0d6e0/#8a8f98 text), switch inset SidebarFrame background from background-subtle to surface-sunken, and prevent unwanted line wrapping in sidebar and dropdown items.
- Updated dependencies [fbb3a74]
  - @pongpakbn/tokens@0.17.2
  - @pongpakbn/icons@0.17.2

## 0.17.1

### Patch Changes

- b677a31: Refine dark mode neutral ladder to cool charcoal (Linear-inspired), separate dark background.subtle from surface.card so progress tracks and subtle chips remain visible on cards, add a subtle track ring to Progress, and raise Thai caption/label-sm font size to 13px for legibility.
- 6ab2399: Use primary text color for `.wds-illustration` in dark mode so monochrome illustrations remain crisp and legible on dark surfaces.
- Updated dependencies [b677a31]
  - @pongpakbn/tokens@0.17.1
  - @pongpakbn/icons@0.17.1

## 0.17.0

### Minor Changes

- e7ab21e: Central Workspace Platform hardening, accessibility/UX fixes, and standards tooling:

  - `@pongpakbn/auth`: enforce `config.access` in `/auth/token`, guard malformed JWT decoding, merge safe default `publicPaths` (`/auth`, `/wds-workspace.json`, `/api/health`), export `createAuthRouteHandler` catch-all helper, add hub token refresh, and fix form/dialog validation & error handling.
  - `@pongpakbn/ui`: fix P0/P1 crashes and accessibility issues across `AmountInput`, `Calendar`/`DatePicker`, `Textarea`/`Select`, `Combobox`, `CommandPalette`, `DataTable`, `Slider`, `Checkbox`/`Radio`/`Switch`, `Navigation`/`SidebarFrame`, `ActionMenu`, `FileDropzone`, `Toast`, `Chart`, `Progress`/`UsageMeter`, `Tooltip`, and `Button`.
  - `@pongpakbn/tokens`: add `@pongpakbn/tokens/preset/mono.css` single entrypoint, fix WCAG 1.4.11 secondary button border contrast, and scope density/contrast/lang resets.
  - `@pongpakbn/themes`, `@pongpakbn/icons`, `@pongpakbn/illustrations`, `@pongpakbn/cat-avatars`: harden `themeScript`/`cookieGetter`/`ThemeScope`, fix `aria-label` passthrough and `[data-motion="reduce"]`, and add `/* @__PURE__ */` tree-shaking annotations.
  - `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`: fix `cva()`/`tv()` traversal and `no-outline-none` multi-arg `cn()`, and add `no-custom-auth`, `no-emoji`, and `no-deep-import`.

### Patch Changes

- e13ce71: Navigation: the skip link is at least 24px tall when it shows (WCAG 2.2 target size). FileDropzone: the disabled state uses the disabled foreground color instead of 60% opacity and sets `aria-disabled`, so its text no longer fails the contrast check.
- Updated dependencies [e7ab21e]
- Updated dependencies [03f3a81]
  - @pongpakbn/tokens@0.17.0
  - @pongpakbn/icons@0.17.0

## 0.16.0

### Patch Changes

- @pongpakbn/icons@0.16.0
  - @pongpakbn/tokens@0.16.0

## 0.15.1

### Patch Changes

- 2c8fc64: A `Modal` opened from inside a `Drawer` now opens above it. The Modal's scrim, which also holds the dialog, was on
  `layer.overlay` (300); the dialog's own `z-modal` only counted inside that layer, so it stayed below the Drawer's content
  (`layer.modal`, 400) and opened behind it. The scrim is now on `layer.modal`, so the later Modal paints on top and its
  scrim dims the Drawer too.
- @pongpakbn/icons@0.15.1
  - @pongpakbn/tokens@0.15.1

## 0.15.0

### Patch Changes

- @pongpakbn/icons@0.15.0
  - @pongpakbn/tokens@0.15.0

## 0.14.0

### Minor Changes

- 90b0ed7: Components no longer assume one product's defaults.

  - `SignedAmount` has no built-in currency. It takes `currency` from the new `WdsProvider` `currency` prop (`<WdsProvider lang="th" currency="THB">`), or from its own `currency` prop; with neither it shows a plain signed number. **Breaking:** apps that relied on the old THB default must set `currency` on `WdsProvider` (one line) or the `฿` disappears.
  - `Stepper` reads its screen-reader status words ("เสร็จแล้ว" / "Completed", "ขั้นตอนปัจจุบัน" / "Current step") from `WdsProvider` like every other component, instead of defaulting to English. `statusText` still overrides them. It is now a client component.

### Patch Changes

- @pongpakbn/icons@0.14.0
  - @pongpakbn/tokens@0.14.0

## 0.13.0

### Minor Changes

- 69e087b: `SegmentedNav`: the SegmentedControl look for links between sibling pages (`items` with `href` and `current`,
  `linkAs` for the router link, the same `variant`, `size`, `pill`, `fullWidth` and `scrollable`). The current link
  carries `aria-current="page"`. Products no longer need to copy SegmentedControl's classes onto their own links.

### Patch Changes

- @pongpakbn/icons@0.13.0
  - @pongpakbn/tokens@0.13.0

## 0.12.0

### Minor Changes

- 388d473: - `Toaster` takes `position` (`bottom-end` default, `top-end`, `top-center`, `bottom-center`). Toasts are easier to
  read: label-lg title, body-md description, a 20px icon, more padding and a tone stripe on the start edge.
  - `SegmentedControl` `subtle`: the selected segment has a `border-strong` border. Its fill alone was about 1.1:1
    (light) and 1.2:1 (dark) against the track, and its shadow does not show in dark mode (WCAG 1.4.11).
    Contrast pairs now check `border.strong` against `background.subtle` and `surface.overlay`.

### Patch Changes

- Updated dependencies [388d473]
  - @pongpakbn/tokens@0.12.0
  - @pongpakbn/icons@0.12.0

## 0.11.0

### Minor Changes

- 4a8d5e6: Add the selected Cat waking up loading illustration with gentle head and tail motion, crisp eyelid poses, play/pause controls, and reduced-motion support. Provide a direct waking-cat import and an optional decorative indicator slot in LoadingState while preserving its delay, skeleton behavior, and live announcements.

### Patch Changes

- Updated dependencies [c3af9cf]
  - @pongpakbn/tokens@0.11.0
  - @pongpakbn/icons@0.11.0

## 0.10.0

### Patch Changes

- @pongpakbn/icons@0.10.0
  - @pongpakbn/tokens@0.10.0

## 0.9.0

### Minor Changes

- b1cbaee: `SidebarBrand` takes `logo` as an alternative to `icon`: the product's own logo artwork (an `<img>`, or a light and a dark one toggled with `dark:`), shown without the primary tile in the same square, fitted inside it and decorative (`name` stays the label, visually hidden in the rail). Workspace products use it to show their app logo in the sidebar header.

### Patch Changes

- @pongpakbn/icons@0.9.0
  - @pongpakbn/tokens@0.9.0

## 0.8.0

### Minor Changes

- c4142a8: - `Sidebar` covers a full app shell, so products stop hand-rolling their own side menu:

  - `SidebarItem` without `href` is a button (`onClick`) for items that open a panel or start a mode; new `disabled` (stays visible and named, cannot be activated) and `title`.
  - The current item gets an indicator bar in `nav.indicator`. There is one bar per sidebar and it slides from the old item to the new one when the current page changes (the sidebar stays mounted in a layout), with the active background fading in and the icon popping once. All on motion tokens, so reduced motion is instant.
  - `Sidebar` takes `action` (the view's primary button between the header and the items, hidden in the rail) and `collapseBelow` (`md`, `lg` or `xl`): an icon rail below the breakpoint and the full sidebar from it up, in CSS only, with tooltips in the rail. In the rail a `badge` becomes a dot on the icon.
  - New `SidebarBrand` (`icon`, `name`) for `header`: the product tile and name, the same in Workspace and every app; the name is visually hidden in the rail. With `collapseBelow`, the collapse toggle shows only where the full sidebar does.
  - Inside a `SidebarFrame` (the sidebar, the content panel) and in sheets, drawers and dialogs, every scroll area gets a thin, faded scrollbar with no arrow buttons, just the thumb (darker on hover); scrolling is unchanged.
  - New app frame, the Inset Content layout every workspace product uses: `SidebarFrame`, `SidebarInset`, `SidebarInsetHeader`, `SidebarTrigger` and `useSidebarFrame`.
    - `SidebarFrame` (`variant: 'default' | 'inset'`, `breakpoint`: `md`, `lg` (default) or `xl`). With `inset` the sidebar sits on the frame's subtle background without a border, and the content (`SidebarInset`) is a rounded, raised panel with a gap on the top, bottom and end, from the breakpoint up (flush below it). By default (`scroll="panel"`) the panel is exactly the viewport minus the gaps and scrolls itself, so its rounded corners always show; `scroll="document"` lets the window scroll instead.
    - Pass the sidebar as `sidebar` and the frame runs it: a sticky full-height column from the breakpoint up, a left drawer below it (closed again when an item is chosen), and the collapse state (`storageKey` remembers it on the device, `autoCollapseBelow` (default `xl`) starts it collapsed on narrower screens). A `Sidebar` inside follows the frame and drops its own toggle; `useSidebarFrame()` gives custom parts `collapsed` and `inDrawer`.
    - `SidebarInsetHeader` is the top of the panel, not a full-width top bar: sticky, the panel's background, `SidebarTrigger` (collapse or expand from the breakpoint up, open the drawer below it) and `title` at the start, actions (`children`) at the end.
    - The frame sets `--wds-sidebar-inset-height` (content area height: 100dvh while flush, the panel inner height when inset), `--wds-sidebar-inset-header-height` and `--wds-sidebar-inset-gap` for pages locked to the visible height.
  - `SidebarGroup` takes `className` (for example `mt-auto` to pin settings to the bottom).
    - New CSS variable `--wds-nav-sidebar-rail-width` so a page can offset its content next to a fixed sidebar.

### Patch Changes

- @pongpakbn/icons@0.8.0
  - @pongpakbn/tokens@0.8.0

## 0.7.0

### Minor Changes

- e84d5bc: New `@pongpakbn/illustrations`: 11 hand-drawn illustrations in the Notionaly style (empty box, no results, not found, error, offline, done, conversation, savings, avatar, cat, doodles) as React components (`EmptyBoxIllustration`, …). One ink in `currentColor`, decorative by default (`label` gives an accessible name), sized to their container.

  `EmptyState` and `ErrorState` take an `illustration`, shown instead of the icon on page-level states. Illustrations use the primary text colour, and the muted text colour in dark mode (`.wds-illustration` in `styles.css`).

### Patch Changes

- @pongpakbn/icons@0.7.0
  - @pongpakbn/tokens@0.7.0

## 0.6.0

### Minor Changes

- e218169: Add `CommandPalette` and `CommandPaletteTrigger`: search a list the product already holds (pages, projects, commands) and jump to a result from the keyboard. A Modal with an ARIA combobox, results grouped in a chosen order, Thai-safe matching, an optional Ctrl or Cmd + K shortcut and an exported `filterCommands`. New i18n strings: `search`, `results`, `commandPaletteHint`, `noResultsFor`.

### Patch Changes

- @pongpakbn/icons@0.6.0
  - @pongpakbn/tokens@0.6.0

## 0.5.0

### Minor Changes

- 84df209: Add `Label` (standalone label for controls outside a `Field`), `Table` primitives (`Table` with a required `caption`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`) for lists that need their own row markup (row click, per-row state, custom phone layout) and `Pagination` (previous/next with "page x of y", optional summary text and rows-per-page select). New i18n strings: `pagination`, `rowsPerPage`.

### Patch Changes

- @pongpakbn/icons@0.5.0
  - @pongpakbn/tokens@0.5.0

## 0.4.0

### Minor Changes

- 9ec1be9: Add five components promoted from a product: `SectionCard` and `SectionCardLink` (titled region with one header action), `ActionMenu` (row "more" menu with destructive items last), `FileDropzone` (localized drop-or-click file picker that keeps the real input), `SignedAmount` (signed money with a true minus and spoken direction, any currency), and `UsageMeter` (used vs limit that can pass 100%, with tone thresholds). New i18n strings: `viewAll`, `dropzoneIdle`, `dropzoneReplace`, `amountPlus`, `amountMinus`.

### Patch Changes

- @pongpakbn/icons@0.4.0
  - @pongpakbn/tokens@0.4.0

## 0.3.1

### Patch Changes

- 9bb39a3: Docs and tests only: the install guide and the `@pongpakbn/ui` README now tell products to use the design system's `cn` instead of stock `tailwind-merge` (which silently drops `text-caption` and the other type roles before a text colour, so text renders at 16px). Added tests covering `text-caption` with a colour and with a product CSS variable.
- @pongpakbn/icons@0.3.1
  - @pongpakbn/tokens@0.3.1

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

- Updated dependencies [6510629]
- Updated dependencies [6510629]
  - @pongpakbn/tokens@0.3.0
  - @pongpakbn/icons@0.3.0

## 0.2.0

### Minor Changes

- ba4b93e: Batch 5: Stack/Inline/Grid/Container, Combobox, Chart, DataTable, DatePicker (พ.ศ.), Stepper; `data-density="compact"` and `data-contrast="more"` overlays; card/badge/control/nav/table component tokens; `theme-compat.css`; self-hosted Thai-subset fonts (`@pongpakbn/fonts`); ESLint plugin and Stylelint config.
- 4bf2d7b: Add `SegmentedControl` (pick one of 2–5 options; `subtle`/`solid`, `pill`, `fullWidth`, optional counts) and 37 icons: bed-double, briefcase, cloud-sun, hand, heart-pulse, phone, plane, shopping-bag, utensils, bookmark, calendar-clock, cloud-off, database, eraser, flame, graduation-cap, headphones, history, languages, message-circle, message-square, mic, newspaper, presentation, rotate-ccw, send, shuffle, signal, sliders-horizontal, sparkles, sticky-note, tags, turtle, undo-2, volume-2, volume-x, wifi-off.

### Patch Changes

- e0bfb31: Tabs `pill`: the active tab now uses the `nav.item-background-active` / `nav.item-foreground-active` tokens instead of `action.primary.subtle`, and the `mono` brand's `nav.item-background-active` is stronger (neutral.200 light, neutral.700 dark). Before, the selected pill was nearly the same as the surface in `mono`, so only the text colour showed the active tab.
- Updated dependencies [ba4b93e]
- Updated dependencies [e0bfb31]
- Updated dependencies [4bf2d7b]
  - @pongpakbn/tokens@0.2.0
  - @pongpakbn/icons@0.2.0
