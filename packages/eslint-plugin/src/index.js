// @pongpakbn/eslint-plugin — keeps product code on the design system.
//
// Flat config (ESLint 9):
//   import wds from '@pongpakbn/eslint-plugin';
//   export default [wds.configs.recommended];
import noArbitraryValues from './rules/no-arbitrary-values.js';
import noRawScaleUtilities from './rules/no-raw-scale-utilities.js';
import noDynamicClassnames from './rules/no-dynamic-classnames.js';
import noVisualOverride from './rules/no-visual-override.js';
import colorUtilityRole from './rules/color-utility-role.js';
import noOutlineNone from './rules/no-outline-none.js';

const rules = {
  'no-arbitrary-values': noArbitraryValues,
  'no-raw-scale-utilities': noRawScaleUtilities,
  'no-dynamic-classnames': noDynamicClassnames,
  'no-visual-override': noVisualOverride,
  'color-utility-role': colorUtilityRole,
  'no-outline-none': noOutlineNone,
};

const plugin = {
  meta: { name: '@pongpakbn/eslint-plugin', version: '0.1.0' },
  rules,
  configs: {},
};

plugin.configs.recommended = {
  name: '@pongpakbn/recommended',
  files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
  plugins: { wds: plugin },
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  rules: Object.fromEntries(Object.keys(rules).map((r) => [`wds/${r}`, 'error'])),
};

export default plugin;
export { rules };
