---
"@pongpakbn/tokens": patch
"@pongpakbn/ui": patch
"@pongpakbn/icons": minor
---

Polish found while migrating a real app:

- **Tabs (`underline`)**: `TabsList` no longer shows a vertical scroll arrow. With `overflow-x-auto` the other axis computed to `auto`, and the 1px underline border made the list overflow by 1px. It now sets `overflow-y-hidden`.
- **Type role utilities** (`text-heading-*`, `text-body-*`, …): `font-weight` now reads `--tw-font-weight` first, so an explicit `font-normal` / `font-bold` class overrides the role's weight regardless of CSS order (where those utilities exist, i.e. with `theme-compat.css`). The strict `theme.css` is unchanged: it still has no `font-*` weight utilities.
- **Drawer**: edges are positioned with individual `top-0 bottom-0 end-0` (and `start-0`) instead of `inset-y-0` / `inset-x-0`, so a consumer class such as `top-auto bottom-4` merges in `cn()` without needing `!important`.
- **Icons**: +10 icons: `book-open`, `cards`, `list`, `grid`, `flag`, `play`, `maximize`, `lightbulb`, `keyboard`, `refresh-cw` (89 total).
