# 06 — Accessibility architecture

Accessibility is a system property. The DS guarantees it for components and tokens, and products inherit it as long as they compose rather than override.

## 6.1 Baseline

| Item | Standard |
|---|---|
| Conformance target | **WCAG 2.1 AA** for every component in every theme combination. |
| Adopted from WCAG 2.2 AA now (cheap, high value) | 2.4.11 Focus Not Obscured (sticky headers/BottomNavigation use `scroll-padding`), 2.5.8 Target Size (Minimum) 24×24, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication (no CAPTCHA-only, allow paste in OTP/password) |
| Assistive tech support matrix | VoiceOver iOS 17+ (Thai voice "Kanya") + Safari, TalkBack (Android 13+) + Chrome, NVDA 2024+ + Chrome/Firefox on Windows, VoiceOver macOS + Safari. Keyboard-only on all desktop browsers. Windows forced colors. 200% and 400% zoom. |
| Ownership | DS team owns component a11y. Products own page structure, copy, headings, focus order across components. |

## 6.2 Contrast requirements

| Element | Minimum | Enforced by |
|---|---|---|
| Body and UI text (<24px, or <18.66px bold) | 4.5:1 | token-lint pairs (`text.*` on every surface) + axe |
| Large text (≥24px or ≥18.66px bold) | 3:1 (we still target 4.5 for headings) | axe |
| Icons that convey meaning | 3:1 against adjacent background | `feedback.*.icon` pairs |
| Control boundaries (input borders, checkbox, switch track, radio) | 3:1 | `control.border`, `control.track`, `control.checked` pairs |
| Focus indicator | 3:1 vs both the ring-offset and the surrounding surface. 2px minimum thickness. | `focus.ring` pairs |
| Chart marks, data lines | 3:1 vs card | `chart.*` pairs |
| Placeholder text | 4.5:1 (stricter than WCAG on purpose; users mistake it for a value otherwise) | `control.placeholder` pair |
| Disabled | Exempt, but must differ visibly from enabled (not color alone: also cursor and opacity on icons) | Review |
| High-contrast mode (`data-contrast="more"`) | 7:1 text, 4.5:1 non-text | Overlay pairs × 1.5 |

## 6.3 Focus-visible rules

1. Every interactive element shows a focus indicator on keyboard focus (`:focus-visible`), never on mouse click for buttons.
2. The single implementation is a 2px ring in `color.focus.ring` with a 2px offset in `color.focus.ring-offset`, built as `outline` (not `box-shadow`, so it survives forced colors). The `FocusRing` utility class is the only allowed way.
3. Never `outline: none` without the replacement. Lint: `wds/no-outline-none`.
4. The ring follows the component radius (`outline` follows `border-radius` in all evergreen browsers).
5. Focus is never obscured by sticky UI: `scroll-padding-top: var(--header-height)` and `scroll-padding-bottom` for BottomNavigation.
6. Text inputs show focus by border color *and* ring. Color change alone isn't enough.

## 6.4 Keyboard navigation rules

| Context | Keys | Behavior |
|---|---|---|
| Page | Tab / Shift+Tab | Logical DOM order. No positive `tabindex`. Skip link first. |
| Composite widgets (Tabs, RadioGroup, Toolbar, Menu, Listbox, grid calendar) | Arrows, Home/End | One Tab stop; arrows move within (roving tabindex) |
| Buttons, links | Enter (both), Space (buttons) | Native |
| Overlays (Modal, Drawer, Popover, Menu, Select) | Esc | Close and return focus to the trigger |
| Modal / modal Drawer | Tab | Trapped inside. Background `inert`. |
| Combobox | ↓ opens, ↑↓ navigate, Enter selects, Esc clears/closes | APG combobox |
| Table with selection | Space toggles row checkbox | Row checkbox is the focus target |
| Toast region | F8 | Moves focus to the latest toast |
| DatePicker grid | Arrows, PageUp/Down, Shift+PageUp/Down, Home/End | APG date-picker dialog |

## 6.5 ARIA patterns

| Component | Pattern (WAI-ARIA APG) | Key attributes |
|---|---|---|
| Button / IconButton | Button | `aria-pressed` (toggle), `aria-busy` (loading), `aria-label` (icon-only) |
| Checkbox | Checkbox (tri-state) | `aria-checked="mixed"` |
| Radio | Radio group | `role=radiogroup`, fieldset/legend |
| Switch | Switch | `role=switch`, `aria-checked` |
| Select | Listbox (Radix) / native select | `aria-expanded`, `aria-activedescendant` |
| Combobox | Combobox 1.2 | `role=combobox`, `aria-controls`, `aria-autocomplete="list"` |
| Tabs | Tabs | `role=tablist/tab/tabpanel`, `aria-selected`, `aria-controls` |
| Modal | Dialog (modal) / Alert dialog | `aria-modal`, `aria-labelledby`, `aria-describedby` |
| Drawer | Dialog (modal) or region | as Modal |
| Popover | Disclosure + non-modal dialog | `aria-expanded`, `aria-controls` |
| Tooltip | Tooltip | `role=tooltip`, `aria-describedby` |
| Navigation / Sidebar / BottomNavigation | Landmark + disclosure | `<nav aria-label>`, `aria-current="page"` |
| Table | Table (static) / Grid (only if cell navigation is truly needed) | `aria-sort`, `<caption>` |
| Toast | Live region | `role=status` / `role=alert` |
| Alert | Alert (dynamic) or static content | `role=alert` only if injected |
| Progress | Progressbar | `aria-valuenow/min/max/text` |
| DatePicker | Date picker dialog + grid | `role=grid`, `aria-selected`, live month label |
| Chart | Image with long description, or group with focusable points | `role=img` + `aria-label`, table alternative |

**Rule:** no ARIA is better than wrong ARIA. Use native elements first. Every ARIA usage in `@pongpakbn/ui` gets a test asserting the attributes.

## 6.6 Screen-reader expectations

- Every control announces **name, role, state, value** (e.g. "Notifications, switch, on").
- Accessible names come from visible labels (2.5.3 Label in Name). An `aria-label` must contain the visible text.
- Icons are `aria-hidden` unless they're the only content, and then the parent has the label.
- Language: `<html lang>` matches the UI locale, and inline foreign text gets `lang` (`<span lang="en">Dashboard</span>` inside Thai UI) so the TTS voice switches.
- Numbers and dates are read in the localized form (`aria-valuetext`, formatters from `@pongpakbn/i18n`). Currency is read as words via the accessible name ("฿1,234.50" is fine for VoiceOver Thai; verify per release).
- Dynamic updates use exactly one live region per update, polite by default. Never announce on every keystroke.
- Loading: `aria-busy` on the region plus one "Loading…" status.

## 6.7 Touch-target requirements

| Rule | Value |
|---|---|
| Minimum target, all interactive elements | 24×24 CSS px (2.5.8), or 24px spacing to neighbors |
| **System standard on coarse pointers** | **44×44 px** (`size.touch-target`). Achieved by visual size or an invisible hit area (`::before` inset). |
| Primary mobile actions | 48px tall (`size.control.lg`) |
| Spacing between adjacent targets | ≥ `space.inline.sm` (8px) |
| Inline text links | Exempt, but line-height ≥1.5 (Thai 1.75) keeps them tappable |

## 6.8 Reduced-motion behavior

See [04-theming §4.6](04-theming.md#46-reduced-motion). Summary: durations go to 0 via tokens, movement is replaced with fades, shimmer and parallax are removed, auto-advancing carousels are disabled, and charts don't animate. Nothing essential is conveyed by motion alone.

## 6.9 Error and validation messaging rules

| Rule | Detail |
|---|---|
| When to validate | On blur for format, on submit for required and cross-field. Never on every keystroke (except strength meters, announced politely). |
| Where | Inline under the field (`ErrorText`, linked by `aria-describedby`, `aria-invalid="true"`). On submit with errors, an **error summary** Alert at the top lists links to each field, and focus moves to it. |
| How it looks | Icon + text + `control.border-invalid`. Never color alone. |
| Copy | Says what happened and how to fix it: "กรอกอีเมลให้ถูกต้อง เช่น name@example.com" / "Enter an email like name@example.com". No blame, no codes, no ALL CAPS. |
| Timing | Errors don't disappear while the user is correcting. They clear on the next valid blur or submit. |
| Server errors | Mapped to field errors when possible. Otherwise an Alert with retry. The `errorId` is copyable. |
| Required fields | Mark either required or optional (one convention per product, both in text). Never an asterisk without a legend. |
| Time limits | Session timeouts warn ≥60s ahead with an extend option (2.2.1). |

## 6.10 Testing strategy

| Layer | Tool | Runs | Catches | Gate? |
|---|---|---|---|---|
| Tokens | `tools/token-lint` contrast matrix | every PR | palette contrast in all themes | ✅ blocks |
| Static | `eslint-plugin-jsx-a11y` + `@pongpakbn/eslint-plugin` (`icon-button-label`, `no-outline-none`, `field-has-label`) | every PR, editor | missing labels, bad ARIA | ✅ blocks |
| Component | Storybook + `@storybook/addon-a11y` (axe) in the Vitest runner, every story × every theme | every PR | rendered contrast, roles, names | ✅ blocks on violations ≥ "serious" |
| Interaction | Storybook play functions (keyboard flows: Tab, arrows, Esc, focus return) | every PR | keyboard regressions | ✅ blocks |
| App | Playwright + `@axe-core/playwright` on key product routes | nightly + pre-release | page-level issues (headings, landmarks) | ⚠ reports |
| Visual | Focus-state and forced-colors screenshots in the visual matrix | every PR (tagged stories) | invisible focus, HC breakage | ✅ blocks |
| Manual | Checklist below, by the a11y champion | each new component, each minor release | everything automation misses (~60%) | ✅ release sign-off |
| Users | Usability sessions with screen-reader and low-vision users (Thai and English) | twice a year | real-world issues | — |

## 6.11 Manual QA checklist (per component, per release)

```text
Keyboard
[ ] Reach every interactive part with Tab; order matches visual order
[ ] Operate fully with keyboard (Enter/Space/arrows/Esc as per §6.4)
[ ] Focus ring visible in every brand × mode theme and in data-contrast="more"
[ ] Focus returns to the trigger after closing overlays
[ ] No keyboard trap (except modal, which releases on close)

Screen reader (VoiceOver iOS + NVDA, both th and en)
[ ] Name, role, state, value announced correctly
[ ] State changes announced (expanded, selected, checked, busy, invalid)
[ ] Errors announced and linked to fields
[ ] Thai text read with the Thai voice; inline English switches voice when lang is set

Visual
[ ] 200% zoom: no loss of content; 400% / 320px width: reflows, no 2-D scroll (except tables)
[ ] Text spacing override (1.4.12) does not clip Thai stacked marks
[ ] Windows forced colors: boundaries, focus, selected state visible
[ ] Information not conveyed by color alone

Motion & touch
[ ] prefers-reduced-motion: no sliding or parallax; nothing essential lost
[ ] All targets ≥44px on a touch device; adjacent targets don't mis-trigger
[ ] Works in portrait and landscape (1.3.4)
```
