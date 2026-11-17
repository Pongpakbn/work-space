# @pongpakbn/ui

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
