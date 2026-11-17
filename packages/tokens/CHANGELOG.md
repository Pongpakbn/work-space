# @pongpakbn/tokens

## 0.2.0

### Minor Changes

- ba4b93e: Batch 5: Stack/Inline/Grid/Container, Combobox, Chart, DataTable, DatePicker (พ.ศ.), Stepper; `data-density="compact"` and `data-contrast="more"` overlays; card/badge/control/nav/table component tokens; `theme-compat.css`; self-hosted Thai-subset fonts (`@pongpakbn/fonts`); ESLint plugin and Stylelint config.

### Patch Changes

- e0bfb31: Tabs `pill`: the active tab now uses the `nav.item-background-active` / `nav.item-foreground-active` tokens instead of `action.primary.subtle`, and the `mono` brand's `nav.item-background-active` is stronger (neutral.200 light, neutral.700 dark). Before, the selected pill was nearly the same as the surface in `mono`, so only the text colour showed the active tab.
