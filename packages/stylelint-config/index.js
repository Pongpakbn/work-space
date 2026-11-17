// @pongpakbn/stylelint-config — the CSS side of "no value that isn't a token".
//
//   // stylelint.config.js
//   export default { extends: ['@pongpakbn/stylelint-config'] };
//
// Rules:
//   - no hard-coded colors (hex, rgb()/hsl()/oklch()/…, or named colors); use var(--wds-color-*) or a role utility
//   - no !important (it defeats the cascade layers the tokens rely on)
//   - no numeric z-index; use var(--wds-layer-*)
//
// To allow a one-off, disable the rule on that line with a reason:
//   /* stylelint-disable-next-line color-no-hex -- brand logo, must match the artwork */
const NAMED_COLOR_PROPS = '/^(color|background(-color)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration-color|box-shadow)$/';

/** @type {import('stylelint').Config} */
export default {
  rules: {
    'color-no-hex': [true, { message: 'Hex colors are not allowed. Use a color token: var(--wds-color-…) (see @pongpakbn/tokens).' }],
    'function-disallowed-list': [
      ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix'],
      { message: 'Color functions with literal values are not allowed. Use a color token: var(--wds-color-…).' },
    ],
    'color-named': ['never', { message: 'Named colors are not allowed. Use a color token: var(--wds-color-…).' }],
    'declaration-no-important': [true, { message: '!important is not allowed: it defeats the @layer order the design tokens depend on. Fix the specificity instead.' }],
    'declaration-property-value-disallowed-list': [
      {
        'z-index': ['/^-?\\d+$/'],
        [NAMED_COLOR_PROPS]: ['/^(white|black)$/i'],
      },
      { message: 'Use a design token instead of a hard-coded value (z-index: var(--wds-layer-…); colors: var(--wds-color-…)).' },
    ],
  },
};
