# 05 — Component architecture and contracts

Contracts come before code. Each contract below becomes `packages/ui/src/components/<name>/<name>.contract.md`, and its Storybook docs page is generated from the same source. Implementation starts from shadcn/ui on Radix, restyled onto tokens.

## 5.1 Component tiers

| Tier | Lives in | Examples | Owner | Stability promise |
|---|---|---|---|---|
| **Foundations** | `@pongpakbn/ui/primitives`, `@pongpakbn/ui/layout` | Box, Stack, Inline, Grid, Container, Field, Label, VisuallyHidden, Portal, FocusRing | DS | SemVer, very stable |
| **Core components** | `@pongpakbn/ui` | everything in §5.4 | DS | SemVer |
| **Patterns / blocks** | `@pongpakbn/ui/registry` (shadcn registry, copied into products) | FilterBar, SettingsSection, DataTableToolbar, AuthForm | DS publishes, product adapts | none after copy |
| **Domain components** | `apps/<product>/src/components` | PortfolioCard, ShipmentTimeline | Product | Product's own |
| **Incubating** | `apps/<product>/src/components/_incubating` | candidates for promotion | Product → DS | none |

## 5.2 Base contract (applies to every core component)

| Aspect | Rule |
|---|---|
| Refs | Forward a ref to the main DOM element (React 19 `ref` prop). |
| `className` | Accepted and merged with `cn()`. **Layout-only**: margin, width, flex/grid placement, `hidden`/visibility. `@pongpakbn/eslint-plugin/no-visual-override` flags color, typography, radius, shadow, padding or border classes on DS components in product code. |
| `style` | Accepted for dynamic layout values (e.g. virtualized row offsets). Lint flags color, font and spacing properties. |
| `asChild` | Supported on components that render a single interactive element (Button, IconButton, ListItem, Navigation items, Tag) via Radix `Slot`, so a router `<Link>` gets Button styling. |
| Polymorphism | Prefer `asChild` over `as`. No `as` prop on interactive components. |
| Sizes | One shared vocabulary: `size: 'sm' \| 'md' \| 'lg'`, default `md`. `sm` is for pointer-dense desktop UIs. On `(pointer: coarse)` the hit area expands to `size.touch-target` (44px) via a pseudo-element. |
| Variants | `variant` names describe **intent** (`primary`, `danger`), never appearance (`blue`, `filled-rounded`). |
| Controlled/uncontrolled | Every stateful component supports both: `value`/`defaultValue`/`onValueChange`, `open`/`defaultOpen`/`onOpenChange`, `checked`/`defaultChecked`/`onCheckedChange` (Radix naming). |
| Data attributes | Root has `data-slot="<component>"` and state attributes (`data-state`, `data-disabled`, `data-invalid`, `data-size`, `data-variant`) for testing and *sanctioned* styling hooks. |
| Labels & copy | Every human-readable string is a prop or child. DS-internal defaults ("Close", "Next month", "Loading") come from `@pongpakbn/i18n` messages in th/en, overridable per instance. |
| Disabled | `disabled` for native semantics. `aria-disabled` + `focusable` for disabled-but-discoverable buttons with a tooltip explaining why. |
| Tokens | Classes come only from token-backed utilities or component-token vars. `create-variants.ts` throws in dev on a non-token class. |
| Testing | Every component ships stories for all variants × sizes × states, a play test for keyboard flow, axe clean in every brand × mode theme, unit tests for logic. |

## 5.3 How product teams customize (summary)

| Allowed | How |
|---|---|
| Change brand look | Brand slot values and theme mapping files (tokens), never component source |
| Position and size in a layout | `className` with layout utilities |
| Compose richer UI | Wrap DS components in domain components. Use slots and children. |
| Request a new variant | Component request issue → DS review (§08) |
| Need a quick experiment | Build in `_incubating` with DS primitives and tokens only |

| Not allowed | Why |
|---|---|
| Edit or fork `@pongpakbn/ui` source, `patch-package` | Breaks upgrades for everyone |
| Override colors, typography, radius or shadows via `className`/`style` | Breaks dark mode, brands, contrast |
| Arbitrary Tailwind values (`bg-[#123456]`, `p-[13px]`) | Lint error. Not a token. |
| Re-implement a DS component under another name | Duplicates a11y work. Use or extend the DS one. |

---

## Implementation status (2026-11-16)

| Status | Components |
|---|---|
| Built in `@pongpakbn/ui` (stories + tests) | All 32 contracts: Button, IconButton, Input, Textarea, Select, Combobox, Checkbox, Radio, Switch, DatePicker, AmountInput, Tag, Badge, Card, ListItem, Table (`DataTable`), Tabs, Navigation, Sidebar, BottomNavigation, Modal, Drawer, Popover, Tooltip, Toast, Alert, Progress, Skeleton, Chart, EmptyState, LoadingState, ErrorState. Plus DropdownMenu, List, Spinner, **Stepper**, and the layout primitives **Stack, Inline, Grid, Container** (token-only spacing) |
| Not built yet | none of the 32 |

Implementation notes for the last five: **Combobox** is an ARIA 1.2 editable combobox (focus stays in the input, `aria-activedescendant`), matches NFC-normalised and case-folded text so Thai input works, ignores Enter during IME composition, and takes `onSearch` for server-side options. **DatePicker / DateRangePicker** hold ISO dates and show/accept พ.ศ. in Thai (`16/11/2569`), also Thai digits; the popover becomes a bottom sheet at ≤ 40rem; the calendar is an ARIA grid with arrow/Home/End/PageUp/PageDown keys. **DataTable** wraps TanStack Table v8: required caption, `aria-sort`, selection with real checkboxes, pagination or `virtualize`, and a card list below 40rem (`meta.hideOnMobile` drops columns there). **Chart** wraps Recharts, uses only `chart.*` tokens, draws at most 6 series and always offers "View as table". Row height, cell padding and header colors come from `table.*` component tokens, so the compact density overlay tightens tables automatically.

Deviations found while building are noted in the contracts below (Toast surface, Sidebar landmark).

## 5.4 Core component contracts

Token columns name **semantic** tokens (without the `color.` prefix where obvious) and **component** tokens.

### Button

| Aspect | Contract |
|---|---|
| Purpose | Triggers an action in place (submit, open, save). Not for navigation; use a link, or `asChild` with a router link when it must look like a button. |
| API | `variant`, `size`, `loading?: boolean`, `loadingLabel?: string`, `iconStart?`, `iconEnd?: ReactNode`, `fullWidth?`, `disabled?`, `asChild?`, `type` (default `"button"`), native button props |
| Variants | `primary` (one per view region), `secondary`, `ghost`, `danger`, `link` |
| Sizes | `sm` 32px · `md` 40px · `lg` 48px (`button.height.*`) |
| States | default, hover, pressed, focus-visible, disabled, loading (keeps width, spinner replaces `iconStart`, `aria-busy`) |
| Accessibility | Native `<button>`. Accessible name from children; icon-only is forbidden (use IconButton). While loading: `aria-busy="true"`, label stays, a polite live region announces `loadingLabel`. Focus ring 2px + 2px offset. Enter/Space activate. |
| Semantic tokens | `action.primary.*`, `action.secondary.*`, `action.danger.*`, `interactive.hover/pressed`, `disabled.*`, `focus.ring/ring-offset`, `text.link` |
| Component tokens | `button.{variant}.background.{state}`, `.foreground`, `.border`, `button.radius`, `.height.*`, `.padding-inline.*`, `.label.*`, `.gap` |
| Composition | `ButtonGroup` for segmented actions. Max one `primary` per form/dialog footer. Destructive confirmation uses `danger` inside a Modal. |
| Extension | New variant only via DS. Brands change shape and colors through `button.*` overrides. |
| Product may | Choose variant/size, add icons, set width via `fullWidth` or layout classes, wrap in a domain component (e.g. `ExportButton`) |
| Product may not | Restyle colors, radius or font. Nest interactive elements inside. Use `primary` for a destructive action. |

### IconButton

| Aspect | Contract |
|---|---|
| Purpose | Compact action represented by an icon only (close, more, favorite). |
| API | `icon: ReactNode` (required), `label: string` (required → `aria-label`), `variant` (`ghost` default, `secondary`, `primary`, `danger`), `size`, `tooltip?: boolean` (default true, shows `label`), `pressed?: boolean` (toggle), `asChild?` |
| Sizes | Square: 32 / 40 / 48px. Icon 16 / 20 / 24px. Hit area ≥44px on coarse pointers. |
| States | as Button, plus `pressed` (`aria-pressed`) for toggles |
| Accessibility | `label` is mandatory and enforced by TypeScript. A Tooltip shows the same text on hover and focus. Toggle IconButtons use `aria-pressed`, and the label must not change when toggled. |
| Tokens | Same as Button: `button.*` (shares file), `size.icon.*` |
| Product may / may not | May pick the icon and variant. May not omit `label` or use a non-`@pongpakbn/icons` icon without matching stroke and grid. |

### Input

| Aspect | Contract |
|---|---|
| Purpose | Single-line text entry. |
| API | Rendered inside `<Field label hint error required>`. Input props: `type` (text, email, tel, url, password, search, number discouraged → use AmountInput), `size`, `prefix?`/`suffix?: ReactNode` (icons or text adornments), `clearable?`, `invalid?` (usually from Field), native input props |
| Variants | `outline` (default). A `filled` variant may be added later, gated by brand demand. |
| Sizes | `sm` 32 · `md` 40 · `lg` 48px (`control.height.*`). Font ≥16px on mobile (prevents iOS zoom). |
| States | default, hover, focus, filled, disabled, read-only, invalid, autofill (restyled to tokens) |
| Accessibility | `Field` wires `<label for>`, `aria-describedby` (hint + error), `aria-invalid`, and `aria-required` with a visible "required" or "optional" marker (the convention is set per product; never asterisk-only). Errors appear as text below, not color only. Password reveal toggle is a labelled IconButton. |
| Semantic tokens | `control.*`, `text.primary`, `control.placeholder`, `feedback.danger.foreground` (error text), `focus.ring`, `disabled.*`, `typography.body.md` |
| Component tokens | `control.height.*`, `control.padding-inline`, `control.radius`, `control.border-width` |
| Composition | Always inside `Field` (lint warns on an orphan Input without `aria-label`). Adornments are non-interactive unless they're an IconButton. |
| Product may | Choose type, adornments, validation timing (on blur by default) |
| Product may not | Hide the label (use `Field labelHidden`, which keeps it for screen readers), use placeholder as the label, change height or border |

### Textarea

| Aspect | Contract |
|---|---|
| Purpose | Multi-line text entry. |
| API | `rows` (default 3), `autoResize?: { minRows, maxRows }`, `maxLength?` + `showCount?`, `invalid?`, native props |
| Sizes | Width from layout. Padding follows `control.*`. |
| States | as Input |
| Accessibility | Character count is announced politely at 80%, 90% and 100% of `maxLength`, not on every key. Count text is linked via `aria-describedby`. |
| Tokens | `control.*`, `typography.body.md` (th line-height 1.75) / component `control.*` |
| Product may / may not | May set rows and limits. May not disable resize *and* autoResize together (content becomes unreachable). |

### Select

| Aspect | Contract |
|---|---|
| Purpose | Pick one option from a short, known list (≤ ~15). Longer or searchable lists → Combobox. |
| API | `value`/`defaultValue`/`onValueChange`, `placeholder`, `options?: {value, label, disabled?, group?}[]` or children (`Select.Item`, `Select.Group`, `Select.Separator`), `size`, `invalid?`, `native?: boolean` (renders `<select>`; default **true on coarse pointers**) |
| States | closed, open, focus, disabled, invalid, item: highlighted / selected / disabled |
| Accessibility | Radix Select (listbox pattern): typeahead, arrow keys, Home/End, Esc closes and returns focus. On mobile the native `<select>` gives the OS picker (best for Thai input and screen readers). |
| Semantic tokens | `control.*`, `surface.overlay`, `elevation.overlay`, `interactive.hover/selected`, `layer.dropdown` |
| Component tokens | `control.*` |
| Product may / may not | May supply options and groups. May not put rich interactive content in items. |

### Combobox

| Aspect | Contract |
|---|---|
| Purpose | Searchable single or multi select, async options, free-text entry. |
| API | `value`, `onValueChange`, `multiple?`, `options` or `loadOptions(query, signal)`, `filter?` (default: locale-aware, diacritic-insensitive, Thai-safe substring), `allowCreate?`, `renderOption?`, `emptyMessage`, `loadingMessage`, `debounceMs` (250), `size`, `invalid?` |
| States | idle, typing, loading, results, empty, error, selected (chips for multi) |
| Accessibility | WAI-ARIA combobox 1.2 pattern: `role="combobox"` input, `aria-expanded`, `aria-controls`, `aria-activedescendant`. The result count is announced politely ("5 results"). Multi-select chips are removable with Backspace and labelled buttons. |
| Semantic tokens | `control.*`, `surface.overlay`, `elevation.overlay`, `interactive.*`, `text.muted` |
| Component tokens | `control.*`, `badge.*` (chips) |
| Product may / may not | May provide `renderOption` with *non-interactive* rich content and its own data source. May not replace the filtering with one that breaks Thai (no `toLowerCase` word splitting). |

### Checkbox

| Aspect | Contract |
|---|---|
| Purpose | Toggle an independent option, or select items in a list. |
| API | `checked: boolean \| 'indeterminate'`, `defaultChecked`, `onCheckedChange`, `label` (or children), `labelHidden?` (keep the name for assistive tech, do not draw it: a box inside a table row), `description?`, `disabled`, `invalid`, `required`, `name`, `value` |
| Sizes | Box 16px (sm) / 20px (md). Whole label row is clickable, ≥44px row height on touch. |
| States | unchecked, checked, indeterminate, hover, focus, disabled, invalid |
| Accessibility | Radix Checkbox (`role="checkbox"`, `aria-checked="mixed"` for indeterminate). Groups use `<fieldset><legend>` via `CheckboxGroup`. |
| Semantic tokens | `control.background/border/checked/checked-foreground/border-invalid`, `focus.ring`, `disabled.*` |
| Component tokens | none |
| Product may / may not | May group and describe. May not use a Checkbox for immediate-effect settings (use Switch). |

### Radio

| Aspect | Contract |
|---|---|
| Purpose | Choose exactly one of 2–7 visible options. |
| API | `RadioGroup` (`value`, `onValueChange`, `orientation`, `legend`, `required`, `invalid`) > `Radio` (`value`, `label`, `description?`, `disabled`) |
| States | unchecked, checked, hover, focus, disabled, invalid |
| Accessibility | Radix RadioGroup: one Tab stop, arrow keys move *and* select, `<fieldset>/<legend>`. |
| Tokens | `control.*`, `focus.ring` / none |
| Composition | `RadioCard` variant (bordered selectable card) uses `card.*` + `interactive.selected`. |
| Product may / may not | May use RadioCard for rich choices. May not leave a group with no default when one option is clearly safe. |

### Switch

| Aspect | Contract |
|---|---|
| Purpose | Instantly apply an on/off setting. |
| API | `checked`, `defaultChecked`, `onCheckedChange`, `label`, `description?`, `disabled`, `size: 'sm'\|'md'` |
| States | off, on, hover, focus, disabled, pending (async: thumb shows spinner, `aria-busy`) |
| Accessibility | `role="switch"`, `aria-checked`. The label states the setting, not the action ("Notifications", not "Turn on notifications"). On/off isn't color-only: the thumb position plus an optional check icon. |
| Semantic tokens | `control.track` (off, 3:1 checked), `control.checked` (on), `control.thumb`, `focus.ring` |
| Component tokens | none |
| Product may / may not | May show pending state while saving. May not require a separate "Save" for a Switch (use Checkbox then). |

### DatePicker

| Aspect | Contract |
|---|---|
| Purpose | Select a date or date range, with keyboard-typable input. |
| API | `mode: 'single' \| 'range'`, `value: string \| {from, to}` (**ISO `YYYY-MM-DD`**, timezone-free), `onValueChange`, `min`, `max`, `isDateDisabled?(iso)`, `locale` (from I18nProvider), `calendar: 'gregory' \| 'buddhist'` (default from locale: th → buddhist display), `weekStartsOn` (default from region via `Intl.Locale` week info, falling back to **0 = Sunday for TH**), `presets?` (range), `inputFormat?` |
| Sizes | Trigger uses `control.*`. Calendar cells ≥40px (44px on touch). |
| States | closed, open, focused day, selected, in-range, today, disabled day, outside month, invalid input |
| Accessibility | Input accepts typed dates in the locale format with a visible format hint ("วว/ดด/ปปปป"). Calendar is a grid: arrows move by day/week, PageUp/PageDown by month, Shift+PageUp/Down by year, Home/End to week bounds. Month heading is a live region. On mobile it opens in a Drawer (bottom sheet). |
| Semantic tokens | `control.*`, `surface.overlay`, `elevation.overlay`, `interactive.selected/selected-foreground`, `action.primary.default/foreground` (selected day), `text.muted` (outside days), `border.strong` (today ring) |
| Component tokens | `control.*` |
| Product may / may not | May set ranges, disabled dates, presets. May not store Buddhist-era years. Display only (see 07 §7.6). |

### AmountInput

| Aspect | Contract |
|---|---|
| Purpose | Generic numeric quantity entry with locale grouping and an optional currency or unit. Not tied to any financial domain logic. |
| API | `value: string \| null` (**decimal string**, never float, e.g. `"1234.50"`), `onValueChange({ value: string \| null, formatted: string })`, `currency?: string` (ISO 4217, e.g. `"THB"`), `unit?: string` (e.g. "kg"), `decimalScale` (default from currency: THB 2), `fixedDecimalScale?`, `allowNegative?` (false), `min?`/`max?` (strings), `locale`, `size`, `invalid?` |
| States | empty, typing (raw), formatted (on blur), focus, disabled, invalid (out of range) |
| Accessibility | `<input inputmode="decimal">` (not `type=number`, which breaks grouping, spin and screen readers). The currency symbol is a visible prefix and is also in the accessible name ("Amount, Thai baht"). Out-of-range errors go in Field error text. Grouping separators are ignored on paste. |
| Semantic tokens | `control.*`, `text.secondary` (prefix/suffix), `typography.body.md` with `font-variant-numeric: tabular-nums` |
| Component tokens | `control.*` |
| Product may / may not | May set currency, unit, bounds. May not convert to float in the component or add domain rules (fees, rates). Those belong in product code. |

### Tag

| Aspect | Contract |
|---|---|
| Purpose | Interactive label: filter chip, removable selection, selectable token. |
| API | `children`, `onRemove?` (renders remove button), `selected?` + `onSelectedChange?` (filter chip), `icon?`, `size: 'sm'\|'md'`, `disabled`, `asChild?` |
| Variants | `neutral` (default), `brand` (uses `interactive.selected` when selected) |
| States | default, hover, selected, focus, disabled |
| Accessibility | Filter chips are `<button aria-pressed>`. The remove button is labelled "Remove {label}" (from i18n). Tag groups are lists. |
| Semantic tokens | `background.subtle`, `interactive.hover/selected/selected-foreground`, `border.default`, `text.primary` |
| Component tokens | `badge.radius`, `badge.height`, `badge.padding-inline`, `badge.label` |
| Product may / may not | May use for filters and selections. May not use Tag for status (that's Badge). |

### Badge

| Aspect | Contract |
|---|---|
| Purpose | Non-interactive status or count indicator. |
| API | `tone: 'neutral' \| 'brand' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'progress'`, `emphasis: 'subtle' \| 'tint' \| 'solid' \| 'outline'`, `dot?`, `icon?`, `children` (short text or number), `max?` (count cap → "99+") |
| Sizes | `sm` 20px, `md` 24px |
| Accessibility | Plain text (not `role=status`). Counts on icons need context: `<IconButton label="Notifications, 3 unread">`. Tone is never conveyed by color alone (text or icon required). |
| Semantic tokens | `feedback.{tone}.background/foreground/border` (subtle), `feedback.{tone}.background` + `solid` (tint: no border, vivid label; warning, danger and neutral use `foreground`/`text-secondary` to keep 4.5:1), `progress` = in-flight work (blue), `feedback.{tone}.solid/on-solid` (solid), `action.primary.subtle/*` (brand) |
| Component tokens | `badge.*` (shared with Tag) |
| Product may / may not | May map domain statuses to tones in a product helper (`statusToTone()`). May not invent new tones or colors. |

### Card

| Aspect | Contract |
|---|---|
| Purpose | Container grouping related content on a surface. |
| API | `variant: 'outlined' \| 'elevated' \| 'filled'` (default from brand via `card.*`), `padding: 'none' \| 'sm' \| 'md' \| 'lg'`, `interactive?` (whole-card link/button via `asChild` on `Card.Action`), slots: `Card.Header`, `Card.Title`, `Card.Description`, `Card.Media`, `Card.Content`, `Card.Footer` |
| States | default; interactive: hover (`elevation.raised`), focus-visible (ring on card), pressed, selected |
| Accessibility | Interactive card: one primary link (stretched-link pattern) and secondary buttons still reachable, with no nested interactive content inside a `<button>`. `Card.Title` renders a heading whose level is set by the `as` prop (h2–h4). |
| Semantic tokens | `surface.card`, `border.subtle`, `elevation.raised`, `text.primary/secondary`, `focus.ring` |
| Component tokens | `card.padding`, `card.radius`, `card.elevation`, `card.border` |
| Product may / may not | May compose any content. Domain cards wrap Card. May not change radius, shadow or background. |

### ListItem

| Aspect | Contract |
|---|---|
| Purpose | Row in a vertical list: settings rows, navigation lists, selectable rows, mobile list views. |
| API | Slots: `leading?` (icon, avatar, checkbox), `title`, `description?`, `meta?` (trailing text), `trailing?` (chevron, switch, IconButton); `onClick?` / `href?` / `asChild?`, `selected?`, `disabled?`, `density` (inherits) |
| States | default, hover, pressed, focus, selected, disabled |
| Accessibility | Wrapped in `List` (`<ul>`). An interactive row is one focusable element. With a trailing control (Switch), the control is the interactive element and the row label is its label. No row-level `onClick` plus inner buttons. |
| Semantic tokens | `interactive.*`, `text.primary/secondary/muted`, `border.subtle` (dividers), `space.inset.*` |
| Component tokens | none (reuses `card.*` when grouped in a Card) |
| Product may / may not | May fill slots. May not put two primary actions in one row. |

### Table

| Aspect | Contract |
|---|---|
| Purpose | Display and compare structured data. Built headless on TanStack Table. |
| API | Primitives (`Table` with a required `caption` and `captionVisible?`, `TableHeader`, `TableBody`, `TableRow`, `TableHead` (`sortDirection: 'none' \| 'asc' \| 'desc'` + `onSort` make the header a sort button with `aria-sort`, an up/down icon and a screen-reader hint; without `onSort` it only shows the state), `TableCell`: token-styled semantic parts for lists that need their own row markup such as row click, per-row state or a custom phone layout; a clickable row must also contain a real button or link) plus `DataTable` with `columns`, `data`, `sorting`, `onSortingChange`, `selection?`, `pagination?` or `virtualize?`, `stickyHeader?`, `emptyState`, `loading` (skeleton rows), `density` |
| Variants | `plain`, `striped`, `bordered` |
| States | loading, empty, error, row hover, row selected, sorted column |
| Accessibility | Real `<table>` semantics, with `<caption>` required (visible or visually hidden). Sortable headers are buttons with `aria-sort`. Selection checkboxes are labelled "Select row {name}". Numeric columns are right-aligned with `tabular-nums`. **Mobile:** below `md`, `DataTable` switches to a list: the first column is the row title, columns with `meta.rowActions` sit beside it, and the rest are label/value pairs in two columns (`meta.hideOnMobile` drops one). |
| Semantic tokens | `surface.card`, `background.subtle` (header/stripe), `border.subtle`, `interactive.hover/selected`, `text.secondary` (header) |
| Component tokens | `table.row.height.*`, `table.cell.padding-inline`, `table.header.background` |
| Product may / may not | May define columns, cell renderers, toolbar (from registry block). May not build a div-grid "table". |

### Tabs

| Aspect | Contract |
|---|---|
| Purpose | Switch between views of the same context, without navigation. |
| API | `value`/`defaultValue`/`onValueChange`, `variant: 'underline' \| 'pill'`, `fitted?`, `Tabs.List`, `Tabs.Trigger` (`value`, `icon?`, `badge?`, `disabled`), `Tabs.Content`; `activationMode: 'automatic' \| 'manual'` |
| States | inactive, hover, active, focus, disabled |
| Accessibility | Radix Tabs (tablist/tab/tabpanel), arrow-key roving. The focus ring shows on keyboard focus only (`:focus-visible`) and is drawn inside the trigger (negative offset), because the scrolling list would clip an outside ring. Overflow scrolls horizontally with fade edges on mobile and never wraps. For URL-addressable sections, use Navigation (links), not Tabs. |
| Semantic tokens | `nav.item-foreground/item-foreground-active/indicator`, `interactive.hover`, `action.primary.subtle` (pill), `border.subtle` |
| Component tokens | none (uses `nav.indicator.thickness`) |
| Product may / may not | May set labels and icons. May not use Tabs for steps in a flow (use a Stepper pattern). |

### Navigation (top / header)

| Aspect | Contract |
|---|---|
| Purpose | Primary app header with brand, global navigation links and utility actions. |
| API | `Navigation` with slots `brand`, `items: { label, href, icon?, active?, badge? }[]` or `Navigation.Item` children, `actions` (search, account), `mobileBreakpoint` (default `lg`; below it items collapse into a Drawer menu) |
| States | item: default, hover, active (current page), focus |
| Accessibility | `<nav aria-label>` (from i18n "Main"). Current link has `aria-current="page"`. A skip link ("Skip to content") is rendered first. Mobile menu button is an IconButton with `aria-expanded` and `aria-controls`. |
| Semantic tokens | `nav.*`, `layer.sticky`, `elevation.raised` (on scroll) |
| Component tokens | `nav.item.height`, `nav.item.radius`, `nav.indicator.thickness` |
| Product may / may not | May supply items, brand logo (from brand package), actions. May not add a second top bar style. |

### ThemeToggle

| Aspect | Contract |
|---|---|
| Purpose | Flip between light and dark. |
| API | `<ThemeToggle value? onChange? label? />` (an `IconButton`, ghost by default). `value` is `'light' \| 'dark'`; `onChange` gets the theme to switch to (wire it to `useTheme().setMode` from `@pongpakbn/themes`). Without `value` it follows `useResolvedTheme()`, which reads `<html data-theme>` with `useSyncExternalStore` + `MutationObserver`, renders `light` on the server and never throws during SSR. |
| Accessibility | The name describes the action ("Switch to dark mode"), so the button is not a pressed toggle. The icon (sun in light, moon in dark) is decorative. |

### DataTableToolbar

| Aspect | Contract |
|---|---|
| Purpose | The same tools above every table: search, filters, actions. |
| API | `<DataTableToolbar search={{ value, onChange, label, placeholder? }} filters={[{ id, label, value, onChange, options, placeholder? }]} actions? activeFilters? onResetFilters? foldFilters? label? />`. `activeFilters` (`{ id, label, onRemove }[]`) shows as removable tags under the toolbar with a "Clear all filters" button when `onResetFilters` is given; `foldFilters` folds the dropdowns behind a "Filters" button (with the active count) below `sm`. Holds no state: the product owns the values and filters the rows (or asks the server). Works with `DataTable` and `Table` primitives. |
| Accessibility | `role="search"` named "Table tools"; the field and each dropdown have an accessible name; the clear button appears only when there is text. Sorting stays on the column headers (`DataTable`, or `TableHead` `sortDirection`). |

### Disclosure

| Aspect | Contract |
|---|---|
| Purpose | One section that opens and closes; several in a row make an accordion. |
| API | `<Disclosure summary defaultOpen? open? onOpenChange? disabled?>children</Disclosure>` (Radix Collapsible). |
| Accessibility | A real button with `aria-expanded` controlling the panel; the chevron is decorative. Prefer it over a hand-styled `<details>`. |

### Breadcrumb

| Aspect | Contract |
|---|---|
| Purpose | Show where the current page sits among its parents, with a way back up. |
| API | `<Breadcrumb items={[{ label, href? }]} linkAs? label? />`. `items` run from the outermost page to the current one; `linkAs` is the router link (as on `Sidebar`). Client component (reads the language for the landmark name). |
| States | link (default, hover, focus), plain ancestor (no `href`), current page (last item). Long labels truncate. |
| Accessibility | `<nav aria-label>` (default "Breadcrumb" / "เส้นทางหน้า") with an ordered list; the last item is `aria-current="page"` and never a link; separators are `aria-hidden` and mirror in RTL. |
| Semantic tokens | `text.primary` (current), `text.secondary` (ancestors), `text.muted` (separator) |
| Component tokens | none |
| Usage rules | Build it from **real pages only** (a top-level page from the sidebar, then its sub-pages); never menu group labels, and do not always start with the app's home page. Show it from **two levels up**: a single level duplicates the page title and the sidebar. The last item is the current page; for an unknown page fall back to the nearest known parent. Typical place: `SidebarInsetHeader` `leading`. |
| Product may / may not | May build the `items` list from its routes. May not put a menu group label or a decorative home crumb in it. |

### Sidebar

| Aspect | Contract |
|---|---|
| Purpose | Persistent vertical navigation for app-style products (desktop/tablet). |
| API | `collapsible: 'icon' \| 'offcanvas' \| 'none'`, `open`/`onOpenChange`, `Sidebar.Header`, `Sidebar.Group` (`label`, collapsible), `Sidebar.Item` (`icon`, `label`, `href`, `active`, `badge`), `Sidebar.Footer`. Persisted state via cookie. |
| States | expanded, collapsed (icon rail, labels as tooltips), responsive rail (`collapseBelow`: rail below a breakpoint, full from it up, CSS only), mobile off-canvas (Drawer). Items: default, hover, current (one indicator bar in `nav.indicator` per sidebar that slides to the current item, background fades in, icon pops once; motion tokens, so reduced motion is instant), disabled |
| Implemented API | `Sidebar` (`label`, `header`, `action` primary-action slot hidden in the rail, `footer`, `collapsible`/`collapsed`/`defaultCollapsed`/`onCollapsedChange`, `collapseBelow: 'md' \| 'lg' \| 'xl'`, `linkAs`), `SidebarBrand` (`icon` (drawn on the primary tile) or `logo` (the product's own artwork, light and dark, without the tile), and `name`: the product mark and name for `header`, in the same place and size in every workspace product), `SidebarGroup` (`label`, `className` for layout such as `mt-auto`), `SidebarItem` (`label`, `icon`, `href` or `onClick` (no `href` = a button), `current`, `badge` (a dot on the icon in the rail), `disabled`, `title`). A page beside a fixed sidebar offsets by `--wds-nav-sidebar-rail-width` / `--wds-nav-sidebar-width`. App frame (Inset Content, used by every workspace product): `SidebarFrame` (`variant: 'default' | 'inset'`, `breakpoint: 'md' | 'lg' | 'xl'` default `lg`, `scroll: 'panel' | 'document'` default `panel`, `sidebar`, `storageKey`, `autoCollapseBelow` default `xl`, `drawerTitle`, `drawerDescription`) + `SidebarInset` + `SidebarInsetHeader` (`title`, `titleAs`, `trigger`, `leading` after the trigger for a Breadcrumb, actions as children, `trailing` after them, `divider` default true) + `SidebarTrigger` (icon follows the state: panel-left-close while the sidebar or drawer is shown, panel-left-open while hidden; `icon` or `iconOpen` / `iconClosed` replace it) + `useSidebarFrame()`. Inset: sidebar on `background.subtle` without its border, content a `radius.container.lg` panel with `shadow.raised` and a `space.inset.sm` gap, from the breakpoint up; with `sidebar` the frame owns the rail, the phone drawer and the collapse state. No full-width top bar: the header is the top of the panel. Variables for viewport-locked pages: `--wds-sidebar-inset-height`, `--wds-sidebar-inset-header-height`, `--wds-sidebar-inset-gap`. Scroll listeners go on `[data-slot="sidebar-inset"]` with `scroll=panel`. | 'inset'`, `insetFrom: 'md' | 'lg' | 'xl'`, default `lg`) + `SidebarInset`. Inset (Inset Content): sidebar on `background.subtle` without its border, content a `radius.container.lg` panel with `shadow.raised` and an `space.inset.sm` gap, from the breakpoint up. `scroll: 'panel' | 'document'` (default `panel`: the panel is viewport-high and scrolls itself, so its corners always show; scroll listeners go on `[data-slot="sidebar-inset"]` there). `--wds-sidebar-inset-height` (content area height) and `--wds-sidebar-inset-gap` for pages locked to the visible height. |
| Accessibility | `<nav aria-label>` is the only landmark (no `<aside>` wrapper, which would add an unnamed complementary landmark; caught by axe), `aria-current`, collapse toggle labelled with `aria-expanded`. In the collapsed rail every item has a tooltip **and** an `aria-label`. Keyboard: Tab through items. Groups are disclosure buttons. |
| Semantic tokens | `nav.*`, `border.subtle`, `surface.card` |
| Component tokens | `nav.sidebar.width.{expanded: 16rem, collapsed: 3.5rem}`, `nav.item.*`, `nav.sidebar-group-gap` (space between groups; defaults to `space.stack.md`, set it on the sidebar to tighten, e.g. `0.75rem` for unlabelled groups) |
| Product may / may not | May configure groups and items, and put it in a dark `ThemeScope`. May not exceed 2 nesting levels. |

### BottomNavigation

| Aspect | Contract |
|---|---|
| Purpose | Primary navigation on mobile (below `md`) for 3–5 top-level destinations. |
| API | `items: { label, icon, activeIcon?, href, badge? }[]` (3–5, dev-time assertion), `value` (active) |
| States | default, active, pressed, focus |
| Accessibility | `<nav aria-label>`. Labels always visible (no icon-only). `aria-current="page"`. Each target ≥48px tall. Respects `env(safe-area-inset-bottom)`. Hidden when the on-screen keyboard is open. |
| Semantic tokens | `nav.*`, `elevation.raised`, `layer.sticky` |
| Component tokens | `nav.item.*`, `nav.indicator.*` |
| Product may / may not | May choose destinations and icons. May not use more than 5 items or mix with a Sidebar on the same breakpoint. |

### StatCard / StatGrid

| Aspect | Contract |
|---|---|
| Purpose | The summary-number card of an overview page, and the row that lays several out. |
| API | `<StatCard label value hint? icon? badge? tone?: 'default' \| 'inverse' loading? />`, `<StatGrid columns?: 2 \| 3 \| 4 aria-label? />`. Extra attributes go to the root element. |
| States | default, inverse (the one hero card of a view), loading (skeletons in the same lines) |
| Accessibility | The icon tile is `aria-hidden`; the label names the card. `StatGrid` is a `<section>`: give it `aria-label` to make it a landmark. |
| Semantic tokens | `card.*` component tokens, `surface.inverse`, `text.inverse`, `text.secondary`, `background.subtle` |
| Product may / may not | May put any node in `value`/`hint`. May not use more than one `inverse` card per view. |

### PageHeader

| Aspect | Contract |
|---|---|
| Purpose | The heading of a page: the page's h1, a description, the main action, a back link, and a sub-section switch. |
| API | `<PageHeader title description? action? back?={{ href, label, as? }} tabs? />`. `back.as` is your router's link component. |
| Accessibility | Renders `<header>` with the page `<h1>`; the back link is a real link with a touch-size target; tabs sit under the title row. |
| Product may / may not | May put one primary action in `action`. May not render a second h1 on the page. |

### ConfirmDialog

| Aspect | Contract |
|---|---|
| Purpose | A yes/no decision (delete, discard, leave) in a small dialog. |
| API | `<ConfirmDialog open onOpenChange title description confirmLabel? cancelLabel? busyLabel? tone?: 'default' \| 'danger' errorMessage? onConfirm />`. `onConfirm` may be async. |
| States | idle, running (locked: no second submit, no dismiss, Cancel disabled), failed (stays open with a danger Alert, retry allowed) |
| Accessibility | Modal focus trap and return; title and description are the dialog's name and description; the error is `role="alert"`. |
| Product may / may not | May add content between the description and the buttons through `children`. May not close it from `onConfirm` itself: it closes when `onConfirm` resolves. |

### ModalForm / DrawerForm

| Aspect | Contract |
|---|---|
| Purpose | A form inside a dialog or drawer where the fields scroll and the footer stays put. |
| API | `<ModalForm footer={<ModalFooter>…</ModalFooter>} disabled? …formProps>fields</ModalForm>` placed after the header. The footer is a prop so it sits outside the scroll area yet inside the `<form>`. |
| Accessibility | `disabled` wraps fields and footer in one `<fieldset disabled>`, so everything locks together while saving. |

### Modal (Dialog)

| Aspect | Contract |
|---|---|
| Purpose | Interrupting task or decision that needs focus. |
| API | `open`/`onOpenChange`, `size: 'sm' \| 'md' \| 'lg' \| 'fullscreen'`, `role: 'dialog' \| 'alertdialog'`, `dismissible` (default true; false for alertdialog), `initialFocus?`, `Modal.Header`/`Title` (required)/`Description`/`Body`/`Footer`, `onDismissAttempt?` (for unsaved-changes guard), `dirty`/`onDiscard` (Esc, outside click and the corner close button ask before discarding), `ModalCancel` (a footer button that asks the same way while `dirty`; `ModalClose` closes at once) |
| States | closed, opening, open, closing |
| Accessibility | Radix Dialog: focus trap, focus returns to the trigger, Esc closes (unless alertdialog), `aria-labelledby` the Title, `aria-describedby` the Description. Background is `inert`, scroll locked. Below `sm`, `md`/`lg` render full-screen or as a bottom-sheet Drawer. |
| Semantic tokens | `surface.overlay`, `overlay.scrim`, `elevation.modal`, `layer.modal`, `motion.duration.slow`, `motion.easing.enter/exit` |
| Component tokens | `dialog.radius`, `dialog.padding`, `dialog.max-width.*`, `dialog.scrim` |
| Product may / may not | May fill content and actions (max 2 footer buttons + tertiary link). May not stack modals more than 2 deep or open a modal on page load. |

### Drawer

| Aspect | Contract |
|---|---|
| Purpose | Side or bottom panel for secondary tasks, filters, mobile menus, bottom sheets. |
| API | `side: 'left' \| 'right' \| 'bottom' \| 'top'`, `open`/`onOpenChange`, `size: 'sm' \| 'md' \| 'lg'` (width of a left/right drawer: 400 / 560 / 768px from `dialog.drawer-size.*`; default `sm`), `dirty` + `onDiscard` (also on `ModalContent`: while `dirty`, Esc, an outside click and the built-in close button open a "Discard unsaved changes?" confirmation with Keep editing / Discard; `onDiscard` runs after the user confirms. A Cancel button you draw yourself is not intercepted, so it should decide for itself), `modal` (default true), `snapPoints?` (bottom sheet), `Drawer.Header/Title/Body/Footer` |
| Accessibility | As Modal (non-modal variant: no focus trap, `role="region"` + label). Bottom sheet has a visible drag handle *and* a close button (drag is never the only way to close). |
| Tokens | As Modal; `dialog.*`. A Modal is at most `dialog.max-height` (90svh) tall: its `ModalBody` scrolls while the header and footer stay put, and the body has a small padding so focus rings of fields at its edge are not clipped. In dark mode `surface.overlay` is one step lighter than `surface.card` so menus, select lists and dialogs separate from cards. |
| Product may / may not | May use for filters and details. May not use a non-modal drawer that covers primary content on mobile. |

### Popover

| Aspect | Contract |
|---|---|
| Purpose | Non-modal floating panel with interactive content anchored to a trigger. |
| API | `open`/`onOpenChange`, `side`, `align`, `sideOffset` (token `space.inline.sm`), `Popover.Trigger`, `Popover.Content` (`aria-label` if no heading), `Popover.Close` |
| Accessibility | Radix Popover: trigger has `aria-expanded`/`aria-controls`, Esc closes and returns focus, focus moves into content. Collision-aware positioning. On mobile, content wider than the viewport becomes a Drawer. |
| Semantic tokens | `surface.overlay`, `border.subtle`, `elevation.overlay`, `layer.popover`, `radius.container.sm` |
| Component tokens | none |
| Product may / may not | May place forms and lists inside. May not use for essential info only visible on hover (that's not a popover). |

### Tooltip

| Aspect | Contract |
|---|---|
| Purpose | Short supplementary label for a control on hover/focus. |
| API | `content: string` (plain text, ≤ ~80 chars), `side`, `delayDuration` (600ms; 0 when moving between tooltips), `children` (the trigger, must be focusable) |
| Accessibility | Shows on hover **and** focus, hides on Esc, hoverable (WCAG 1.4.13). Linked via `aria-describedby` (or it is the `aria-label` source for IconButton). Never contains interactive content or essential info. Touch: not shown on tap; the info must exist elsewhere. |
| Semantic tokens | `surface.inverse`, `text.inverse`, `typography.caption`, `layer.tooltip`, `radius.control.sm` |
| Component tokens | none |
| Product may / may not | May set text. May not put links or rich content (use Popover). |

### Toast

| Aspect | Contract |
|---|---|
| Purpose | Brief, non-blocking feedback about a completed or failed background action. |
| API | Imperative: `toast({ tone: 'neutral' \| 'success' \| 'danger' \| 'info' \| 'warning', title, description?, action?: { label, onClick }, duration? })`; `<Toaster position>` mounted once. Default duration 5s, 10s with action, persistent for danger with action. |
| States | entering, visible, paused (hover/focus), exiting |
| Accessibility | Live region: `role="status"` (polite) for neutral/success/info, `role="alert"` for danger. Pauses on hover and focus. Actions reachable via a hotkey (F8 to focus the region, announced once). Never the only place a critical error appears. Undo actions must also exist elsewhere for a reasonable time. |
| Semantic tokens | `surface.overlay`, `text.primary/secondary`, `feedback.{tone}.icon`, `elevation.overlay`, `layer.toast`, motion tokens. **Changed during implementation:** an inverse surface put light-mode icon colors on a near-black background, failing contrast. The overlay surface keeps icons token-lint-guaranteed (≥3:1). |
| Component tokens | none |
| Product may / may not | May trigger with product copy. May not use Toast for form validation errors or show more than 3 at once (queue). |

### Alert

| Aspect | Contract |
|---|---|
| Purpose | Inline, persistent message about a section or page state. |
| API | `tone: 'info' \| 'success' \| 'warning' \| 'danger'`, `title?`, `children`, `icon?` (default per tone), `action?`, `onDismiss?`, `variant: 'subtle' \| 'outline'` |
| Accessibility | Static alerts are plain content (heading + text). Alerts injected after load use `role="alert"` (danger/warning) or `role="status"`. The icon is decorative (`aria-hidden`) and the tone is stated in text ("Error:" prefix visually hidden if title doesn't say it). |
| Semantic tokens | `feedback.{tone}.background/border/foreground/icon` |
| Component tokens | none |
| Product may / may not | May write content and action. May not create new tones or use `danger` for non-errors. |

### Progress

| Aspect | Contract |
|---|---|
| Purpose | Show completion of a known (determinate) or unknown (indeterminate) process. |
| API | `value?: number` (0–100, omit for indeterminate), `max`, `label` (required, visible or `labelHidden`), `showValue?`, `tone: 'brand' \| 'success' \| 'warning' \| 'danger'`, `variant: 'linear' \| 'circular'`, `size` |
| Accessibility | `role="progressbar"`, `aria-valuenow/min/max`, `aria-valuetext` (localized "45%"), `aria-label`. Indeterminate omits valuenow. Reduced motion: no sliding animation. |
| Semantic tokens | `background.subtle` (track), `action.primary.default` / `feedback.{tone}.solid` (fill), `motion.duration.deliberate` |
| Component tokens | none |
| Product may / may not | May label steps. May not use Progress as a decorative meter (use a Meter pattern with `role="meter"`). |

### UsageMeter

| Aspect | Contract |
|---|---|
| Purpose | How much of a limit is used (budget, quota, plan), including going over it. |
| API | `value`, `max` (> 0), `label` (required), `labelHidden?`, `warnAt` (ratio, default 0.8), `dangerAbove` (ratio, default 1), `tone?` (override), `size` |
| Accessibility | Built on Progress: `role="progressbar"` named "label + true %"; the bar value is clamped to `max`, the visible text shows the real percentage (e.g. 112%). Tone is never the only signal: the percentage is always shown. |
| Semantic tokens | as Progress: `background.subtle` (track), `feedback.{success,warning,danger}.icon` (fill), `text.secondary/primary` |
| Component tokens | none |
| Product may / may not | May set thresholds per domain. May not use it for task completion (use Progress). |

### Skeleton

| Aspect | Contract |
|---|---|
| Purpose | Placeholder for content whose layout is known while loading. |
| API | `shape: 'text' \| 'rect' \| 'circle'`, `lines?` (text), `width`/`height` via layout classes, `loading` + `children` (renders children when done) |
| Accessibility | Skeletons are `aria-hidden`. The loading container sets `aria-busy="true"`, and a single visually hidden "Loading…" status is announced by LoadingState/parent. Shimmer disabled under reduced motion. |
| Semantic tokens | `background.subtle`, `interactive.hover` (shimmer highlight), `radius.control.sm`, `motion.duration.deliberate` |
| Component tokens | none |
| Product may / may not | May compose skeletons that mirror real layouts. May not use skeletons for >~3s operations without progress or LoadingState. |

### Chart

| Aspect | Contract |
|---|---|
| Purpose | Token-themed wrapper around Recharts (shadcn chart pattern) for line, bar, area, pie/donut and sparkline. |
| API | `ChartContainer` (`config: Record<seriesKey, { label, color?: 'categorical.1'…'6' \| 'positive' \| 'negative' \| 'sequential.n' }>`, `aria-label`, `description`), `ChartTooltip`, `ChartLegend`, plus Recharts children. Data and number formatting via `@pongpakbn/i18n` formatters (`valueFormatter`). `table?: boolean` renders an accessible data-table alternative. |
| States | loading (skeleton), empty (EmptyState), error (ErrorState), interactive hover/focus point |
| Accessibility | Container `role="img"` + `aria-label` + long description, **or** `role="group"` with focusable points when interactive (arrow keys between points, tooltip on focus). A "View as table" toggle is required for any chart conveying exact values. Max 6 categorical series. Series also differ by shape or dash/pattern. Up/down uses ▲▼ and sign, not only green/red. Animations off under reduced motion. |
| Semantic tokens | `chart.categorical.*`, `chart.sequential.*`, `chart.positive/negative/neutral`, `chart.grid/axis/label`, `surface.overlay` (tooltip), `typography.caption` |
| Component tokens | none. Colors are passed to SVG via CSS (`style={{ fill: 'var(--wds-color-chart-categorical-1)' }}`), or `useTokenValue()` for canvas renderers. |
| Product may / may not | May choose chart type and series mapping. May not pass hex colors or exceed 6 categorical series (group the rest into "Other"). |

### SectionCard

| Aspect | Contract |
|---|---|
| Purpose | A titled region on an overview page with at most one header action (usually "View all"). |
| API | `title`, `description?`, `action?`, `titleAs: 'h2' \| 'h3' \| 'h4'`, `children`. `SectionCardLink`: `href`, `as?: LinkComponent`, `children?` (default i18n "View all") |
| Accessibility | `<section aria-labelledby>` pointing at the title, so it is a named region. The link has a trailing decorative arrow and a touch-target height on coarse pointers. |
| Semantic tokens | `card.*` (border, background, radius, padding, gap), `text.link`, `typography.heading.sm` |
| Component tokens | reuses `card` |
| Product may / may not | May put any single action in the header. May not stack several buttons there (use ActionMenu). |

### ActionMenu

| Aspect | Contract |
|---|---|
| Purpose | The "…" menu of a row, card or list item for secondary actions. |
| API | `label` (required, names the trigger for its row), `items: { label, onSelect, icon?, destructive?, disabled? }[]`, `align`, `size` |
| Accessibility | DropdownMenu menu-button pattern (arrows, typeahead, Esc returns focus). Destructive items are grouped last after a separator and use danger colour plus their wording. The trigger click stops propagation so a clickable row does not also activate. |
| Semantic tokens | as DropdownMenu and IconButton |
| Component tokens | none |
| Product may / may not | May keep one primary action outside the menu. May not run a destructive action without confirming it (Modal). |

### FileDropzone

| Aspect | Contract |
|---|---|
| Purpose | Pick one file by dropping or clicking, localized and styled, instead of the native file control. |
| API | `file` (controlled), `onFileChange`, `accept?`, `hint?`, `disabled?`, `invalid?`, `id?`, `name?`. Reads id/disabled/invalid/describedBy from `Field`. |
| Accessibility | The real `<input type="file">` stays in the DOM, visually hidden, so `<label>`, keyboard focus (visible ring on the zone) and form submission work. Shows the chosen file name and size. Drops ignore `accept`: the product checks the type. |
| Semantic tokens | `border.default`, `background.subtle`, `interactive.hover`, `action.primary.default/subtle` (dragging), `feedback.danger.border` (invalid), `feedback.success.icon` |
| Component tokens | none |
| Product may / may not | May add a hint and validate the file. May not upload or read the file inside the component. |

### SignedAmount

| Aspect | Contract |
|---|---|
| Purpose | Show an amount with its direction (payment and refund, credit and charge, change). |
| API | `amount`, `sign: '+' \| '-' \| 'none' \| 'auto'` (default auto), `currency?` (ISO 4217; defaults to `WdsProvider`'s `currency`, and with neither the amount is a plain signed number: there is no built-in currency), `fractionDigits` (default 2), `colored?` |
| Accessibility | Visible text (true minus U+2212, symbol) is `aria-hidden`; a visually hidden "plus/minus {amount in words}" (localized, currency name) is read instead. Never shows "−0". Colour is optional and never the only signal (the sign is always shown). |
| Semantic tokens | `feedback.success.foreground` / `feedback.danger.foreground` when `colored` |
| Component tokens | none |
| Product may / may not | May choose the sign per list. May not format money by hand next to it. |

### Label

| Aspect | Contract |
|---|---|
| Purpose | A standalone `<label>` for a control outside a Field: a row with a Switch, a composite control, or a form not yet moved to Field. |
| API | Native `<label>` props (`htmlFor`, `className`, children). No state. |
| Accessibility | Always associated with its control through `htmlFor`/`id` (or by wrapping it). Does not wire hint or error text: the product sets the control's `aria-describedby` and `aria-invalid` itself. |
| Semantic tokens | `text.primary`, `disabled.foreground`, `typography.label.md` |
| Component tokens | none |
| Product may / may not | May use it where Field does not fit. May not use it instead of Field for a plain text control that needs hint or error text. |

### CommandPalette

| Aspect | Contract |
|---|---|
| Purpose | Search a list the product already holds (pages, projects, commands, settings) and jump to one result from the keyboard. For server-side search use Combobox with `onSearch`. |
| API | `open`, `onOpenChange`, `items: { id, label, group?, description?, keywords?, lang?, trailing? }[]`, `onSelect(item)`, `label?`, `placeholder?`, `groupOrder?`, `limit?`, `filter?`, `shortcut?` (default true). `CommandPaletteTrigger` is a search-field-shaped button that opens it and shows the shortcut. `filterCommands(items, query, options)` is the built-in matching, exported for products that rank their own. |
| Accessibility | A Modal (focus trap, Esc closes, focus returns to the trigger) holding an ARIA 1.2 combobox: focus stays in the input, `aria-activedescendant` follows the arrow keys, Enter chooses (ignored during IME composition), results are `role="option"` in a named listbox, an empty result list is announced with `role="status"`. Ctrl or Cmd + K toggles it. `lang` on an item marks text in another language. |
| Matching | Every word of the query must appear in the label, description, keywords or group (NFC, case-insensitive, so Thai works as typed). Results are grouped in `groupOrder`, then by first appearance, with label matches first inside a group. An empty query shows nothing: the palette starts empty. |
| Semantic tokens | as Modal, Input and Kbd; `interactive.selected` and its foreground for the highlighted result, `text.secondary` for descriptions and group headings |
| Component tokens | reuses `dialog` |
| Product may / may not | May supply any items and decide what choosing one does (navigate, run, open outside: put an icon in `trailing`). May not use it for a form control (use Select or Combobox) or hide an action that exists nowhere else. |

### Pagination

| Aspect | Contract |
|---|---|
| Purpose | Previous/next paging for lists the product pages itself (server-side or its own state). A DataTable pages its own rows with `pageSize`. |
| API | `page` (1-based), `pageCount`, `onPageChange`, `summary?` (e.g. the visible range), `pageSizeOptions?` + `pageSize?` + `onPageSizeChange?` (the rows-per-page select shows only when options and handler are both given), `aria-label?` |
| Accessibility | A `<nav>` landmark (localized "Pagination" by default); previous/next are labelled buttons, disabled at the ends; the summary is a polite live region; "Page x of y" is visible text. Renders nothing for one page unless a page-size choice is offered. |
| Semantic tokens | `text.secondary`, as Button (secondary) and Select |
| Component tokens | none |
| Product may / may not | May compute the summary text and the page-size choices. May not replace it with bare numbered links that do not mark the current page. |

### Stepper

| Aspect | Contract |
|---|---|
| Purpose | Show where someone is in a multi-step flow (a wizard of 3–5 ordered steps). Display only: the page owns Back and Next. |
| API | `steps` (`{ id, label, description? }[]`), `current` (zero-based), `label` (names the list), `statusText?` (overrides the screen-reader words, which come from `WdsProvider`: `stepComplete`, `stepCurrent`) |
| Accessibility | An ordered list named by `label`; the current step has `aria-current="step"`; complete and current are announced in text after the label, never by colour alone. Steps are not links. |
| Semantic tokens | `interactive.selected`, `interactive.selected-foreground`, `border.default`, `text.primary`, `text.secondary` |
| Component tokens | none |
| Product may / may not | May label steps and add descriptions. May not make steps clickable, or show more than one current step. |

### EmptyState

| Aspect | Contract |
|---|---|
| Purpose | Explain why there's no content and what to do next. |
| API | `variant: 'first-use' \| 'no-results' \| 'cleared'`, `illustration?` (from `@pongpakbn/illustrations`, page-level states) or `icon`, `title`, `description?`, `primaryAction?`, `secondaryAction?`, `size: 'sm' (inline/table) \| 'md' \| 'lg' (page)` |
| Accessibility | Title is a heading at the contextual level. The illustration is decorative (`aria-hidden`); the title says what it shows. Actions are real Buttons. For filtered no-results, focus stays on the filter and the result count is announced. |
| Semantic tokens | `text.primary/secondary`, `typography.heading.sm/md`, `space.stack.*` |
| Component tokens | none |
| Product may / may not | May supply copy, an illustration from `@pongpakbn/illustrations` (default or lg size; small in-card states keep the icon) and actions. May not show an empty state while loading. |

### LoadingState

| Aspect | Contract |
|---|---|
| Purpose | Region- or page-level loading when layout is unknown, or after a delay. |
| API | `label?` (default i18n "Loading…"), `delayMs` (default 300: nothing shows for fast loads), `variant: 'spinner' \| 'skeleton'` (skeleton takes children), `size`, `fullPage?` |
| Accessibility | `role="status"` + `aria-live="polite"` announces the label once. The parent region gets `aria-busy`. After 10s, shows "Still loading…" text. |
| Semantic tokens | `text.secondary`, `action.primary.default` (spinner), motion tokens |
| Component tokens | none |
| Product may / may not | May set label and delay. May not block the whole page for partial loads. |

### ErrorState

| Aspect | Contract |
|---|---|
| Purpose | Region- or page-level failure with recovery. |
| API | `kind: 'generic' \| 'offline' \| 'not-found' \| 'forbidden' \| 'server'`, `title?`/`description?` (defaults per kind from i18n), `onRetry?`, `retryLabel?`, `secondaryAction?`, `illustration?` (from `@pongpakbn/illustrations`, replaces the kind icon on error and offline pages), `errorId?` (shown small, copyable, for support), `size` |
| Accessibility | Injected errors use `role="alert"`. Focus moves to the title on page-level errors. The retry button is labelled. `errorId` is selectable text, never an image. |
| Semantic tokens | `feedback.danger.icon`, `text.primary/secondary`, `typography.heading.*`, `text.muted` (errorId) |
| Component tokens | none |
| Product may / may not | May write copy and recovery actions. May not show raw stack traces or blame the user. |
