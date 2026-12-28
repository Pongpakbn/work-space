# @pongpakbn/themes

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

No changes in this release.

## 0.18.0

### Minor Changes

- 6e78499: Consolidate to a single ReUI-based design system (`default` brand with Zinc light/dark surfaces, neutral primary/interactive states, and violet/emerald/amber/red bordered-tint status badges), remove the `mono` brand, remove the sidebar left indicator bar, add Cmd/Ctrl+B sidebar toggle, add borderless light/dark Progress and UsageMeter tracks, and add ReUI Badge (`dot`, `outline`, `xs`, `shape`), Alert (`outline`), and Button (`xs`) variants.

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

No changes in this release.

## 0.2.0

### Minor Changes

- ba4b93e: Batch 5: Stack/Inline/Grid/Container, Combobox, Chart, DataTable, DatePicker (พ.ศ.), Stepper; `data-density="compact"` and `data-contrast="more"` overlays; card/badge/control/nav/table component tokens; `theme-compat.css`; self-hosted Thai-subset fonts (`@pongpakbn/fonts`); ESLint plugin and Stylelint config.
