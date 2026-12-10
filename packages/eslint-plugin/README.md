# @pongpakbn/eslint-plugin

ESLint rules that keep product code on the design system. They read class names in `className` / `class` attributes and in `cn()`, `clsx()`, `cva()`, `twMerge()`, `classNames()` and `tv()` calls.

```js
// eslint.config.js  (ESLint 9 flat config)
import wds from '@pongpakbn/eslint-plugin';

export default [wds.configs.recommended];
```

| Rule | Catches | Fix |
|---|---|---|
| `wds/no-arbitrary-values` | `bg-[#123456]`, `p-[13px]`, `w-[calc(…)]` | Use a token utility. `grid-cols-[…]`, `aspect-[…]`, and `p-(--wds-card-padding-md)` token variables are allowed. |
| `wds/no-raw-scale-utilities` | `z-50`, `opacity-50`, `border-2`, `ring-2`, `duration-300` | `z-modal`, a motion token, `wds-focus-ring`. These compile even with the WDS theme, so only lint catches them. |
| `wds/no-dynamic-classnames` | `` `text-${size}` ``, `'bg-' + tone` | Map to complete class names. Tailwind can't see fragments, so the style silently disappears. |
| `wds/no-visual-override` | `<Button className="bg-red-500 rounded-full">` on any `@pongpakbn/ui` component | Use props/variants. Layout classes (margin, width, position, `text-center`) are allowed. `Stack`, `Inline`, `Grid`, `Container` are exempt. |
| `wds/color-utility-role` | `bg-blue-600`, `text-gray-500`, `bg-white` | Role colors: `bg-surface-card`, `text-text-primary`, … |
| `wds/no-outline-none` | `outline-none` with no replacement | `wds-focus-ring` (WCAG 2.4.7). `outline-none` next to `wds-focus-ring` or `focus-visible:outline-*` is fine. |
| `wds/no-custom-auth` | Direct `supabase.auth.signInWithPassword`, `signUp`, `resetPasswordForEmail`, `signInWithOtp` | Use Workspace SSO via `@pongpakbn/auth`. |
| `wds/no-emoji` | Unicode emoji in JSX text, strings, or templates | Use icons from `@pongpakbn/icons` or plain text. |
| `wds/no-deep-import` | Imports into `@pongpakbn/*/src/...` or `@pongpakbn/*/dist/...` | Import from the public package entrypoint. |

## Suppressing a line

Put a `wds-allow` comment on the line above (or the same line), with a reason:

```tsx
{/* wds-allow: marketing hero uses a fixed art-directed height */}
<div className="h-[10rem]" />
```

A normal `// eslint-disable-next-line wds/…` works too.

## Options

```js
{ rules: { 'wds/no-arbitrary-values': ['error', { allow: ['grid-cols', 'aspect'] }] } }
{ rules: { 'wds/no-visual-override': ['error', { source: '@pongpakbn/ui', ignore: ['Stack', 'Inline'] }] } }
```

## Tests

```bash
npm run test --workspace @pongpakbn/eslint-plugin
```

Uses ESLint's `RuleTester` (51 cases). TypeScript projects pass `@typescript-eslint/parser` as usual; the rules only look at generic JSX and string nodes.
