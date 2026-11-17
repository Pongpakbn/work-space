# @pongpakbn/stylelint-config

The CSS side of "no value that isn't a token".

```js
// stylelint.config.js
export default { extends: ['@pongpakbn/stylelint-config'] };
```

| Rule | Blocks | Use instead |
|---|---|---|
| `color-no-hex` | `#123456` | `var(--wds-color-…)` |
| `function-disallowed-list` | `rgb()`, `hsl()`, `oklch()`, `color-mix()` … | `var(--wds-color-…)` |
| `color-named` | `red`, `blue` | `var(--wds-color-…)` |
| `declaration-property-value-disallowed-list` | numeric `z-index`; `white`/`black` on color properties | `z-index: var(--wds-layer-modal)` |
| `declaration-no-important` | `!important` | Fix specificity. The tokens live in `@layer wds.tokens`, which `!important` defeats. |

One-off exceptions need a reason:

```css
/* stylelint-disable-next-line color-no-hex -- logo artwork must match the brand file */
.logo { fill: #123456; }
```

Test: `npm run test --workspace @pongpakbn/stylelint-config` (8 cases).
