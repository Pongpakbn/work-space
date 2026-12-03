# @pongpakbn/illustrations

## 0.15.1

No changes in this release.

## 0.15.0

### Minor Changes

- 551d88e: Add six cat profile avatars, three wide backgrounds with clear central content areas, and four tapered decorative spot illustrations. All assets use currentColor and work in light and dark themes.
- b8ec4ab: The product categories `riphsa` and `vaultessed` are gone: their eight drawings are now one shared category,
  `activities`, with neutral titles and "use when" text. Three were renamed to match: `BillsDueIllustration` is now
  `DateAheadIllustration`, `StatementImportIllustration` is now `PaperworkIllustration`, and `OverBudgetIllustration` is
  now `OverLimitIllustration` (same drawings; the `svg/` files are renamed the same way). `ConversationIllustration`,
  `CatReadingIllustration`, `ReviewDueIllustration`, `ListeningIllustration` and `SavingsIllustration` keep their names.

## 0.14.0

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

### Minor Changes

- 4a8d5e6: Add the selected Cat waking up loading illustration with gentle head and tail motion, crisp eyelid poses, play/pause controls, and reduced-motion support. Provide a direct waking-cat import and an optional decorative indicator slot in LoadingState while preserving its delay, skeleton behavior, and live announcements.

## 0.10.0

### Minor Changes

- 4c5bc02: The set now stars our own white cat instead of people, and grows to 33 illustrations that cover every page-level state (see
  docs 12.7 for which one to use where and 12.8 for display rules).

  - Same names, new drawings, so apps pick them up with no code change: `empty-box`, `no-results`, `not-found`, `error`,
    `offline`, `done`, `conversation`, `savings`, `avatar` and the `cat` mascot.
  - Error codes: `unauthorized` (401), `forbidden` (403), `too-many-requests` (429), `maintenance` (503), `timeout` (504).
  - Empty and system states: `no-notifications`, `empty-trash`, `no-chart-data`, `upload`, `coming-soon`, `loading`,
    `welcome`, `synced`, `update-available`, `cat-sit`, `cat-waking`.
  - App moments: `cat-reading`, `review-due` and `listening` (riphsa); `bills-due`, `statement-import` and `over-budget`
    (vaultessed).
  - Every generated component is marked `/* @__PURE__ */`, so a bundler keeps only the illustrations an app imports (one
    illustration is about 30 KB minified instead of the whole set).
  - Every catalog entry now has a `category` (`empty`, `errors`, `system`, `riphsa`, `vaultessed`, `character`, `decoration`),
    exported as `illustrationCategories` and `IllustrationCategory`, so galleries and docs can group the set. The Workspace
    gallery's "All illustrations" section is grouped this way.

## 0.9.0

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

### Minor Changes

- e84d5bc: New `@pongpakbn/illustrations`: 11 hand-drawn illustrations in the Notionaly style (empty box, no results, not found, error, offline, done, conversation, savings, avatar, cat, doodles) as React components (`EmptyBoxIllustration`, …). One ink in `currentColor`, decorative by default (`label` gives an accessible name), sized to their container.

  `EmptyState` and `ErrorState` take an `illustration`, shown instead of the icon on page-level states. Illustrations use the primary text colour, and the muted text colour in dark mode (`.wds-illustration` in `styles.css`).
