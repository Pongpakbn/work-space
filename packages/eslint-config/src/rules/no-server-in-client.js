const CLIENT_PATH_RE = /(?:^|\/)(?:components|hooks)\/|\.client\.[cm]?[jt]sx?$/;

const FORBIDDEN_SERVER_IMPORTS = [
  { re: /^server-only$/, reason: 'the "server-only" marker module' },
  { re: /(?:^|\/)server(?:\/|$)/, reason: 'a server-only module (**/server/**)' },
  { re: /(?:^|\/)shared\/db(?:\/|\.[cm]?[jt]s|$)/, reason: 'shared database internals (**/shared/db*)' },
];

function hasUseClientDirective(programNode) {
  for (const stmt of programNode.body) {
    if (stmt.type !== 'ExpressionStatement') break;
    if (stmt.directive === 'use client') return true;
    if (stmt.expression?.type === 'Literal' && stmt.expression.value === 'use client') return true;
  }
  return false;
}

function hasAllowComment(context, ...nodes) {
  const source = context.sourceCode ?? context.getSourceCode();
  const comments = source.getAllComments().filter((c) => /wds-allow\b/.test(c.value));
  if (comments.length === 0) return false;
  return nodes.some((node) => {
    if (!node?.loc) return false;
    const line = node.loc.start.line;
    return comments.some((c) => c.loc.end.line >= line - 2 && c.loc.end.line <= line);
  });
}

function matchForbiddenImport(specifier, isUseClient) {
  for (const rule of FORBIDDEN_SERVER_IMPORTS) {
    if (rule.re.test(specifier)) return rule.reason;
  }
  if (isUseClient && specifier.startsWith('node:')) {
    return 'a Node.js built-in module inside a "use client" module';
  }
  return null;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce F/E-B/E boundary: forbid client/UI modules from importing server/, shared/db*, or server-only internals.',
    },
    schema: [],
    messages: {
      boundary: 'Client/UI code cannot import "{{specifier}}" ({{reason}}). Move server access behind a Server Action or /api/v1/ route handler.',
    },
  },
  create(context) {
    const rawFilename = context.filename ?? context.getFilename?.() ?? '';
    const normalizedPath = rawFilename.replace(/\\/g, '/');
    let isClientPath = CLIENT_PATH_RE.test(normalizedPath);
    let isUseClient = false;

    function checkSource(sourceNode, ownerNode) {
      if (!isClientPath && !isUseClient) return;
      if (!sourceNode || sourceNode.type !== 'Literal' || typeof sourceNode.value !== 'string') return;
      const reason = matchForbiddenImport(sourceNode.value, isUseClient);
      if (!reason) return;
      if (hasAllowComment(context, sourceNode, ownerNode)) return;
      context.report({
        node: sourceNode,
        messageId: 'boundary',
        data: { specifier: sourceNode.value, reason },
      });
    }

    return {
      Program(node) {
        if (hasUseClientDirective(node)) isUseClient = true;
      },
      ImportDeclaration(node) {
        checkSource(node.source, node);
      },
      ExportNamedDeclaration(node) {
        if (node.source) checkSource(node.source, node);
      },
      ExportAllDeclaration(node) {
        checkSource(node.source, node);
      },
      ImportExpression(node) {
        checkSource(node.source, node);
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'require' && node.arguments.length >= 1) {
          checkSource(node.arguments[0], node);
        }
      },
    };
  },
};
