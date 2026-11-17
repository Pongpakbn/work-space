import { forEachClassString, hasAllowComment, parseToken, tokens } from '../utils.js';

const DEFAULT_ALLOW = ['grid-cols', 'grid-rows', 'aspect', 'content'];

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow Tailwind arbitrary values such as bg-[#123456] or p-[13px]; use design tokens.' },
    schema: [{ type: 'object', properties: { allow: { type: 'array', items: { type: 'string' } } }, additionalProperties: false }],
    messages: {
      arbitrary: '"{{token}}" is an arbitrary value. Use a design token utility (see @pongpakbn/tokens) or ask the design system team for a new token. A token variable, e.g. p-(--wds-card-padding-md), is allowed.',
    },
  },
  create(context) {
    const allow = context.options[0]?.allow ?? DEFAULT_ALLOW;
    return forEachClassString(context, ({ node, text, owner }) => {
      for (const token of tokens(text)) {
        const { utility } = parseToken(token);
        // utility-[value]  (a leading "[" is an arbitrary property/variant, handled by Tailwind itself)
        const m = utility.match(/^-?([a-z][a-z0-9-]*?)-\[(.+)\](\/.+)?$/);
        if (!m) continue;
        const [, prefix, value] = m;
        if (allow.includes(prefix)) continue;
        if (/^var\(--wds-[a-z0-9-]+\)$/.test(value)) continue;
        if (hasAllowComment(context, owner)) continue;
        context.report({ node, messageId: 'arbitrary', data: { token } });
      }
    });
  },
};
