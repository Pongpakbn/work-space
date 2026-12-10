# @pongpakbn/ui

Core React components for the Workspace Design System. Built on Radix primitives (the shadcn/ui
approach) and styled **only** with `@pongpakbn/tokens`: semantic utilities plus `button.*` component-token
vars. A brand or mode change never needs a code change.

## Use it

```css
/* app.css — order matters */
@import "tailwindcss";
@import "@pongpakbn/tokens/css/base.css";
@import "@pongpakbn/tokens/css/mono.css";          /* your ONE brand */
@import "@pongpakbn/tokens/css/locale-th.css";
@import "@pongpakbn/tokens/tailwind/theme.css";
@import "@pongpakbn/ui/styles.css";                /* focus utilities + makes Tailwind scan @pongpakbn/ui */
```

```tsx
// layout: <html lang="th" data-brand="mono" data-theme="light">
import { WdsProvider, Field, Input, Button } from '@pongpakbn/ui';

<WdsProvider lang="th">
  <Field label="อีเมล" hint="ใช้สำหรับใบเสร็จ" required error={emailError}>
    <Input type="email" />
  </Field>
  <Button loading={saving}>บันทึก</Button>
</WdsProvider>
```

## Components (50)

| Component | Built on | Notes |
|---|---|---|
| `Button` | native / Radix `Slot` | variants primary · secondary · ghost · danger · link; `loading` keeps the label, sets `aria-busy`, announces politely; `asChild` for router links |
| `IconButton` | Button | `label` required (accessible name + tooltip); `pressed` → `aria-pressed`; 44px hit area on coarse pointers |
| `Tooltip` | Radix Tooltip | hover + focus, Esc, plain text only; shares `skipDelayDuration` under `WdsProvider` with standalone fallback |
| `Card` (+ Header/Title/Description/Content/Footer) | — | server-component safe |
| `Badge` | — | tone × emphasis mapped to feedback tokens; `max` → "99+"; server-safe |
| `Alert` | — | static by default; pass `role="alert"`/`"status"` when injected; server-safe |
| `Field` | — | label + hint + error wiring via context; required/optional marker localized |
| `Input` | — | prefix/suffix inside the box; focus ring follows the box |
| `Textarea` | — | `showCount` + `maxLength`; live region speaks only at 80/90/100% |
| `AmountInput` | Input | decimal **string** value, `inputmode="decimal"`, grouping on blur, paste-safe, Thai digits accepted, currency symbol + spoken currency name |
| `Checkbox` | Radix Checkbox | indeterminate → `aria-checked="mixed"`; label row clickable |
| `Switch` | Radix Switch | `role="switch"`, label + description |
| `Slider` | Radix Slider | single or range thumbs, keyboard navigation, optional `showValue` and `formatValue` |
| `Kbd` | native `<kbd>` | keyboard shortcut hint; caption size for readability next to Thai text |
| `Tabs` | Radix Tabs | `underline` · `pill`; roving arrow keys |
| `SegmentedControl` + `SegmentedNav` | Radix ToggleGroup / `<nav>` | pick one of 2–5 options (`subtle` · `solid`, `pill`, `fullWidth`, `scrollable`, optional `count`); `SegmentedNav` renders links for sibling pages |
| `Select` (+ Item/Group/Separator) | Radix Select / native | Field-wired; `native` renders a real `<select>` (recommended on mobile) |
| `Combobox` | Radix Popover | ARIA 1.2 editable combobox with list autocomplete; single or multiple chips, NFC Thai filtering, optional server-side `onSearch` |
| `RadioGroup` + `Radio` | Radix RadioGroup | fieldset/legend; arrows move + select; `variant="card"`; name excludes the description |
| `Tag` | — | filter chip (`aria-pressed`) or removable (labelled remove button) |
| `Modal` (+ parts) | Radix Dialog | sizes sm/md/lg/fullscreen; `dismissible={false}` → alertdialog for confirmations |
| `Drawer` (+ parts) | Radix Dialog | right/left/top/bottom (bottom sheet); RTL-aware slide animations; optional `hideCloseButton`; shares `dialog.*` tokens with Modal |
| `Popover` | Radix Popover | non-modal panel, collision-aware |
| `DropdownMenu` (+ items) | Radix DropdownMenu | icon/shortcut/destructive items, checkbox and radio items |
| `Toast` / `toast()` / `<Toaster>` | Radix Toast | external store, max 3 + queue, danger is assertive; overlay surface (not inverse) |
| `Progress` | Radix Progress | linear/circular, determinate/indeterminate, localized valuetext, optional `valueText` override |
| `Skeleton` | — | `lh`-based lines (Thai gets taller lines); shimmer only under motion-safe; server-safe |
| `EmptyState` | — | first-use · no-results · cleared; server-safe |
| `LoadingState` | — | silent for fast loads (300ms), one announcement, "still loading" after 10s |
| `ErrorState` | — | 5 kinds with localized copy, retry, selectable error code, `live`, `autoFocus` |
| `List` + `ListItem` | — | one interactive element per row (link, button or trailing control); server-safe |
| `Navigation` | Drawer | skip link first, collapses into a menu drawer below `collapse` |
| `Sidebar` (+ Brand/Group/Item/Frame/Inset/InsetHeader/Trigger) | Tooltip, Drawer | collapsible icon rail, inset app frame, responsive phone drawer; labels stay in the accessible name |
| `BottomNavigation` | — | 3–5 destinations, labels always visible, safe-area aware; server-safe |
| `Spinner` | — | decorative; spins only under motion-safe |
| `Stack`, `Inline`, `Grid`, `Container` | — | layout primitives with token-only spacing; server-safe |
| `Chart` | Recharts | line/bar/area on `chart.*` tokens (max 6 series), legend, accessible table toggle, empty state |
| `DataTable` | TanStack Table / Virtual | semantic `<table>` with required caption, sorting, selection, paging or virtualization, mobile card layout |
| `Table` + `TableHeader/Body/Row/Head/Cell` | `table.*` tokens | token-styled semantic table parts with a required caption, keyboard-scrollable wrapper; use `DataTable` for sorting, selection and paging |
| `Pagination` | Button, Select | previous/next with "page x of y", optional summary text and rows-per-page select; for lists the product pages itself |
| `DatePicker`, `DateRangePicker`, `Calendar` | Popover, Drawer | ISO values with Thai Buddhist Era (พ.ศ.) display/input, Thai digits accepted, ARIA grid keyboard nav, mobile bottom sheet |
| `Stepper` | — | multi-step wizard progress with `aria-current="step"` and localized screen-reader status |
| `SectionCard` + `SectionCardLink` | Card tokens | titled `<section aria-labelledby>` with one header action; the link takes your router (`as`) and defaults to localized "View all" |
| `ActionMenu` | DropdownMenu + IconButton | row "…" menu from an item list; destructive items last after a separator; clicks do not bubble to a clickable row |
| `FileDropzone` | native file input | drop or click to pick one file; the real input stays (visually hidden) for labels, keyboard and `accept`; Field-wired |
| `SignedAmount` | Intl | "+฿1,200.00" / "−฿120.00" with a true minus; spoken "plus/minus …" for screen readers; any ISO currency; never "−0" |
| `UsageMeter` | Progress | used vs limit; shows the true % past 100 while the bar stays full; tone success → warning (`warnAt`) → danger (`dangerAbove`) |
| `CommandPalette` + `CommandPaletteTrigger` | Modal, Input | search a list you already hold and jump to a result from the keyboard (Ctrl or Cmd + K): ARIA combobox, grouped results, Thai-safe matching, `filterCommands` exported |
| `Label` | native label | standalone label for controls outside a `Field`; you wire `htmlFor` and the control's `aria-describedby`; prefer `Field` for text controls |
| `cn()` | tailwind-merge | configured from the token list (see below) |
| `WdsProvider` | — | `lang` (th/en), DS-internal strings, default currency, shared `Tooltip.Provider`; Thai by default |

### Why `cn()` is token-aware

Stock tailwind-merge doesn't know WDS class names. It treats `text-body-md` (a type role) and
`text-text-primary` (a color) as the same group and **drops one** (there's a test proving it).
`cn()` builds its config from `@pongpakbn/tokens`' generated token list, so `className` overrides merge
correctly and can't drift from the theme.

**Products: use this `cn`, don't write your own.** The shadcn-style default (`twMerge(clsx(...))` from stock `tailwind-merge`) silently
drops `text-caption`, `text-body-*`, `text-heading-*` and `text-label-*` whenever a text colour follows them. The symptom is text that
renders at the 16px default size and no error anywhere. If you also need `clsx` inputs, wrap it:

```ts
import { clsx, type ClassValue } from 'clsx';
import { cn as wdsCn } from '@pongpakbn/ui';

export const cn = (...inputs: ClassValue[]) => wdsCn(clsx(inputs));
```

## Develop

```bash
npm run test --workspace @pongpakbn/ui
```

```bash
npm run build --workspace @pongpakbn/ui
```

The build is a per-file `tsc` emit, not a bundler, so each module keeps its own `'use client'`
directive. The build script fails if a directive goes missing. `Card`, `Badge` and `Alert` have no
directive and render in Server Components.

Tests (Vitest + Testing Library + axe-core) cover keyboard behavior, ARIA wiring, localization and
axe on every component. Color contrast is not checked in jsdom: tokens are contrast-gated in
`tools/token-lint`, and in-browser checks come with Storybook.
