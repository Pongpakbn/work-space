import { forEachClassString, hasAllowComment, parseToken, tokens } from '../utils.js';

const REMOVES = /^(outline-none|outline-hidden|outline-0)$/;
const REPLACES = (variants, utility) =>
  utility === 'wds-focus-ring' ||
  utility === 'wds-focus-ring-within' ||
  (variants.some((v) => /^(focus-visible|focus-within|focus)$/.test(v)) && /^(outline|ring)/.test(utility) && !REMOVES.test(utility));

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow removing the focus outline without providing a replacement (WCAG 2.4.7 / 2.4.11).' },
    schema: [],
    messages: {
      outline: '"{{token}}" removes the focus indicator and nothing replaces it. Use the wds-focus-ring utility (a visible, contrast-checked ring that also survives forced-colors mode).',
    },
  },
  create(context) {
    return forEachClassString(context, ({ node, text, owner }) => {
      const parsed = tokens(text).map((t) => ({ t, ...parseToken(t) }));
      if (parsed.some((p) => REPLACES(p.variants, p.utility))) return;
      for (const p of parsed) {
        if (REMOVES.test(p.utility) && !hasAllowComment(context, owner)) context.report({ node, messageId: 'outline', data: { token: p.t } });
      }
    });
  },
};
