# @pongpakbn/icons

96 original line icons on a 24px grid with a 1.75px stroke, colored by `currentColor` and sized by the `size.icon.*` tokens. Server-component safe.

```tsx
import { SearchIcon, AlertCircleIcon } from '@pongpakbn/icons';

<SearchIcon />                                  // decorative: aria-hidden, 20px (md)
<SearchIcon size="sm" />                        // sm 16 · md 20 · lg 24 · inherit = 1em
<AlertCircleIcon label="ข้อผิดพลาด" />          // meaningful on its own: role="img" + aria-label
```

- **Size** comes from `--wds-size-icon-*` through inline styles, with px fallbacks, so icons work without Tailwind scanning this package. To size from CSS instead, use an important utility (`[&_svg]:size-icon-sm!`), as `IconButton` does.
- **Color** is always `currentColor`. Set it on the parent with a text utility (`text-feedback-danger-icon`).
- **RTL:** direction-implying icons (arrows, chevrons, panel-left toggles, log-out, external-link) carry `data-directional` and mirror under `dir="rtl"` (rule in `@pongpakbn/ui/styles.css`).
- **Catalog:** see the SVG sources in `svg/` or generated exports in `src/icons.generated.tsx`.

## Adding an icon

1. Draw it on a 24×24 artboard with a 1.75px stroke, round caps and joins, and no fills.
2. Save it as `svg/<kebab-name>.svg`, containing only `path`/`circle`/`rect`/`line`/`polyline`/`ellipse` with geometry attributes.
3. Run `npm run generate --workspace @pongpakbn/icons`. The generator **lints** every file (viewBox, allowed elements and attributes, no hard-coded color) and writes `src/icons.generated.tsx`.
4. `npm run build` runs `generate --check` and fails if the generated file is stale.
