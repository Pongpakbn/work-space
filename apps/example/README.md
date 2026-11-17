# @pongpakbn/example — sample Next.js product app

A small "Workspace" dashboard showing how a product consumes the design system:
Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, `@pongpakbn/tokens`, `@pongpakbn/ui`.

```bash
npm install
```

```bash
npm run example:dev
```

Run both from the repo root, then open http://localhost:4310. `example:dev` rebuilds the tokens and `@pongpakbn/ui` first.

## What it demonstrates

| Concern | Where | How |
|---|---|---|
| Token CSS + Tailwind theme | [`app/globals.css`](app/globals.css) | `base.css` → brand CSS → `locale-th.css` → `tailwind/theme.css`. A real product imports **one** brand; this app imports four for the switcher. |
| Theme without flash | [`app/layout.tsx`](app/layout.tsx) | `@pongpakbn/themes`: `readTheme()` on the server renders `data-brand` / `data-theme`, `<ThemeScript>` resolves "system" before paint, `<ThemeProvider>` keeps it in sync. |
| Brand / mode / language switching | [`components/theme-controls.tsx`](components/theme-controls.tsx) | `useTheme()` for brand and mode (instant + cookie); the app's own cookie + `router.refresh()` for language. |
| Token-only styling | `@pongpakbn/ui` + page markup | Semantic utilities (`bg-surface-card`, `p-inset-md`, `text-body-md`); components use component-token vars. No raw colors or sizes. |
| JS access to tokens | [`app/page.tsx`](app/page.tsx) | `vars.color.chart.sequential[4]` from `@pongpakbn/tokens`, typed and theme-reactive. |
| Thai/English formatting | [`lib/i18n.ts`](lib/i18n.ts) | `Intl` with Buddhist-era dates in Thai, `฿` narrow symbol, decimal-string amounts, plural-safe messages. |
| Accessible form | [`components/settings-form.tsx`](components/settings-form.tsx) | Validate on blur, error summary that receives focus, errors as text + border, `aria-describedby`, `role="status"` on success. |

## Components come from @pongpakbn/ui

Every control is imported from [`@pongpakbn/ui`](../../packages/ui/README.md) (Button, Card, Badge, Alert, Field, Input,
AmountInput, Switch). The one local component, [`components/ui/segmented.tsx`](components/ui/segmented.tsx), is a product-level
control built from the same tokens. `app/layout.tsx` wraps the app in `WdsProvider` so DS-internal
strings ("(จำเป็น)" / "(required)", loading text, currency names) follow the language cookie.

## Known shortcuts

- The chart height uses an arbitrary value (`h-[10rem]`), marked with a `wds-allow` comment. It moves into the `@pongpakbn/ui` Chart component in Phase 3.
- Fonts are self-hosted via `@pongpakbn/fonts` (Thai `unicode-range` subsets, docs 07 §7.2).
- If the dev server reports *"Package path ./styles.css is exported … but no valid target file was found"* after you rebuilt packages, Turbopack cached a lookup from the moment `dist/` was being rewritten. Stop the server, delete `apps/example/.next`, and start again. `npm run example:dev` builds packages first, so a normal start doesn't hit this.
