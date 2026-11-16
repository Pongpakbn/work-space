// Shared helpers: find class-name strings in the AST and split Tailwind class tokens.
//
// A "class string" is any string literal / template chunk that ends up in
//   - a `className` / `class` JSX attribute (including inside ternaries, `&&`, arrays), or
//   - the arguments of a class helper call: cn(), clsx(), cva(), twMerge(), classNames(), tv().
// We deliberately look at the string text only; we never try to evaluate expressions.

export const CLASS_HELPERS = new Set(['cn', 'clsx', 'cva', 'twMerge', 'classNames', 'tv']);
export const CLASS_ATTRS = new Set(['className', 'class']);

/** Suppression comment, same convention the example app already uses: `// wds-allow: reason`. */
export function hasAllowComment(context, node) {
  const source = context.sourceCode ?? context.getSourceCode();
  const line = node.loc.start.line;
  return source.getAllComments().some((c) => /wds-allow\b/.test(c.value) && c.loc.end.line >= line - 2 && c.loc.end.line <= line);
}

/** Yields { node, text, dynamic } for each string piece reachable from an expression. */
export function* stringsIn(node) {
  if (!node) return;
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') yield { node, text: node.value, dynamic: false };
      break;
    case 'TemplateLiteral':
      for (const q of node.quasis) yield { node: q, text: q.value.cooked ?? q.value.raw, dynamic: node.expressions.length > 0, template: node };
      for (const e of node.expressions) yield* stringsIn(e);
      break;
    case 'JSXExpressionContainer':
      yield* stringsIn(node.expression);
      break;
    case 'ConditionalExpression':
      yield* stringsIn(node.consequent);
      yield* stringsIn(node.alternate);
      break;
    case 'LogicalExpression':
      yield* stringsIn(node.left);
      yield* stringsIn(node.right);
      break;
    case 'BinaryExpression':
      if (node.operator === '+') { yield* stringsIn(node.left); yield* stringsIn(node.right); }
      break;
    case 'ArrayExpression':
      for (const el of node.elements) yield* stringsIn(el);
      break;
    case 'ObjectExpression':
      for (const p of node.properties) if (p.type === 'Property') yield* stringsIn(p.key.type === 'Literal' ? p.key : null);
      break;
    case 'CallExpression':
      for (const a of node.arguments) yield* stringsIn(a);
      break;
    default:
  }
}

/** Calls `visit` for every class string in the file. */
export function forEachClassString(context, visit) {
  const reported = new Set();
  const run = (root, owner) => {
    for (const s of stringsIn(root)) {
      if (reported.has(s.node)) continue;
      reported.add(s.node);
      visit({ ...s, owner });
    }
  };
  return {
    JSXAttribute(node) {
      if (node.name.type === 'JSXIdentifier' && CLASS_ATTRS.has(node.name.name) && node.value) run(node.value, node);
    },
    CallExpression(node) {
      const callee = node.callee.type === 'Identifier' ? node.callee.name : null;
      if (callee && CLASS_HELPERS.has(callee)) for (const a of node.arguments) run(a, node);
    },
  };
}

/** Split into Tailwind tokens, keeping `[...]` and `(...)` groups intact (they may contain spaces as `_` only). */
export const tokens = (text) => text.split(/\s+/).filter(Boolean);

/** Splits `hover:data-[state=open]:bg-red-500/50!` into { variants: [...], utility: 'bg-red-500/50' }. */
export function parseToken(token) {
  let depth = 0;
  let last = -1;
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === '[' || c === '(') depth++;
    else if (c === ']' || c === ')') depth--;
    else if (c === ':' && depth === 0) last = i;
  }
  const variants = last === -1 ? [] : token.slice(0, last).split(':');
  const utility = token.slice(last + 1).replace(/^!/, '').replace(/!$/, '');
  return { variants, utility };
}
