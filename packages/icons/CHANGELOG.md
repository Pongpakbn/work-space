# @pongpakbn/icons

## 0.24.0

No changes in this release.

## 0.23.2

No changes in this release.

## 0.23.1

No changes in this release.

## 0.23.0

No changes in this release.

## 0.22.0

No changes in this release.

## 0.21.0

No changes in this release.

## 0.20.0

No changes in this release.

## 0.19.0

### Minor Changes

- 5306173: Add `ArrowUpIcon`, `ArrowDownIcon`, `ChevronsUpDownIcon`, `PanelLeftCloseIcon` and `PanelLeftOpenIcon`. The two panel icons are directional and mirror under `dir="rtl"`.

## 0.18.0

No changes in this release.

## 0.17.2

No changes in this release.

## 0.17.1

No changes in this release.

## 0.17.0

### Minor Changes

- e7ab21e: Central Workspace Platform hardening, accessibility/UX fixes, and standards tooling:

  - `@pongpakbn/auth`: enforce `config.access` in `/auth/token`, guard malformed JWT decoding, merge safe default `publicPaths` (`/auth`, `/wds-workspace.json`, `/api/health`), export `createAuthRouteHandler` catch-all helper, add hub token refresh, and fix form/dialog validation & error handling.
  - `@pongpakbn/ui`: fix P0/P1 crashes and accessibility issues across `AmountInput`, `Calendar`/`DatePicker`, `Textarea`/`Select`, `Combobox`, `CommandPalette`, `DataTable`, `Slider`, `Checkbox`/`Radio`/`Switch`, `Navigation`/`SidebarFrame`, `ActionMenu`, `FileDropzone`, `Toast`, `Chart`, `Progress`/`UsageMeter`, `Tooltip`, and `Button`.
  - `@pongpakbn/tokens`: add `@pongpakbn/tokens/preset/mono.css` single entrypoint, fix WCAG 1.4.11 secondary button border contrast, and scope density/contrast/lang resets.
  - `@pongpakbn/themes`, `@pongpakbn/icons`, `@pongpakbn/illustrations`, `@pongpakbn/cat-avatars`: harden `themeScript`/`cookieGetter`/`ThemeScope`, fix `aria-label` passthrough and `[data-motion="reduce"]`, and add `/* @__PURE__ */` tree-shaking annotations.
  - `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`: fix `cva()`/`tv()` traversal and `no-outline-none` multi-arg `cn()`, and add `no-custom-auth`, `no-emoji`, and `no-deep-import`.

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

No changes in this release.

## 0.11.0

No changes in this release.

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

- 6510629: Polish found while migrating a real app:

  - **Tabs (`underline`)**: `TabsList` no longer shows a vertical scroll arrow. With `overflow-x-auto` the other axis computed to `auto`, and the 1px underline border made the list overflow by 1px. It now sets `overflow-y-hidden`.
  - **Type role utilities** (`text-heading-*`, `text-body-*`, …): `font-weight` now reads `--tw-font-weight` first, so an explicit `font-normal` / `font-bold` class overrides the role's weight regardless of CSS order (where those utilities exist, i.e. with `theme-compat.css`). The strict `theme.css` is unchanged: it still has no `font-*` weight utilities.
  - **Drawer**: edges are positioned with individual `top-0 bottom-0 end-0` (and `start-0`) instead of `inset-y-0` / `inset-x-0`, so a consumer class such as `top-auto bottom-4` merges in `cn()` without needing `!important`.
  - **Icons**: +10 icons: `book-open`, `cards`, `list`, `grid`, `flag`, `play`, `maximize`, `lightbulb`, `keyboard`, `refresh-cw` (89 total).

## 0.2.0

### Minor Changes

- ba4b93e: Batch 5: Stack/Inline/Grid/Container, Combobox, Chart, DataTable, DatePicker (พ.ศ.), Stepper; `data-density="compact"` and `data-contrast="more"` overlays; card/badge/control/nav/table component tokens; `theme-compat.css`; self-hosted Thai-subset fonts (`@pongpakbn/fonts`); ESLint plugin and Stylelint config.
- 4bf2d7b: Add `SegmentedControl` (pick one of 2–5 options; `subtle`/`solid`, `pill`, `fullWidth`, optional counts) and 37 icons: bed-double, briefcase, cloud-sun, hand, heart-pulse, phone, plane, shopping-bag, utensils, bookmark, calendar-clock, cloud-off, database, eraser, flame, graduation-cap, headphones, history, languages, message-circle, message-square, mic, newspaper, presentation, rotate-ccw, send, shuffle, signal, sliders-horizontal, sparkles, sticky-note, tags, turtle, undo-2, volume-2, volume-x, wifi-off.
