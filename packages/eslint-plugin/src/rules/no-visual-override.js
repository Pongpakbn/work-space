import { hasAllowComment, parseToken, stringsIn, tokens } from '../utils.js';

// Visual groups a product may not override on a DS component. Layout (margin, width, flex, grid, position,
// alignment) stays allowed: components are placed by the page, not restyled by it.
const VISUAL = [
  /^bg-/, /^border($|-)/, /^rounded($|-)/, /^shadow($|-)/, /^font-/, /^opacity-/, /^ring($|-)/, /^outline($|-)/, /^fill-/, /^stroke-/,
  /^text-(?!left$|center$|right$|start$|end$|justify$|wrap$|nowrap$|balance$|pretty$|ellipsis$|clip$)/,
];
const DEFAULT_LAYOUT_COMPONENTS = ['Stack', 'Inline', 'Grid', 'Container'];

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow restyling @pongpakbn/ui components (color, border, radius, shadow, font) through className.' },
    schema: [{ type: 'object', properties: { source: { type: 'string' }, ignore: { type: 'array', items: { type: 'string' } } }, additionalProperties: false }],
    messages: {
      override: '"{{token}}" restyles <{{name}}>. Use its props/variants, or ask for a new variant; className on DS components is for layout only (margin, width, position).',
    },
  },
  create(context) {
    const source = context.options[0]?.source ?? '@pongpakbn/ui';
    const ignore = new Set(context.options[0]?.ignore ?? DEFAULT_LAYOUT_COMPONENTS);
    /** local name -> imported name, for `import { Button as B } from '@pongpakbn/ui'` */
    const local = new Map();
    return {
      ImportDeclaration(node) {
        if (node.source.value !== source) return;
        for (const s of node.specifiers) if (s.type === 'ImportSpecifier') local.set(s.local.name, s.imported.name);
      },
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        const imported = local.get(node.name.name);
        if (!imported || ignore.has(imported) || !/^[A-Z]/.test(imported)) return;
        const attr = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === 'className');
        if (!attr?.value || hasAllowComment(context, attr)) return;
        for (const s of stringsIn(attr.value)) {
          for (const token of tokens(s.text)) {
            const { utility } = parseToken(token);
            if (VISUAL.some((re) => re.test(utility))) context.report({ node: s.node, messageId: 'override', data: { token, name: imported } });
          }
        }
      },
    };
  },
};
