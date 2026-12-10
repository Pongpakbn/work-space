import path from 'node:path';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DYNAMIC_SEGMENT_RE = /^\[(?:\.\.\.)?[a-zA-Z0-9_-]+\]$|^\[\[\.\.\.[a-zA-Z0-9_-]+\]\]$/;
const KNOWN_SUFFIXES = ['.test', '.spec', '.stories', '.story', '.config', '.client', '.server', '.module', '.d'];

function stripCompoundSuffixes(stem) {
  let current = stem;
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of KNOWN_SUFFIXES) {
      if (current.endsWith(suffix) && current.length > suffix.length) {
        current = current.slice(0, -suffix.length);
        changed = true;
      }
    }
  }
  return current;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce kebab-case filenames across Workspace projects.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignore: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      notKebab: 'Filename "{{filename}}" must use kebab-case (e.g. "{{suggestion}}").',
    },
  },
  create(context) {
    const ignore = new Set(context.options[0]?.ignore ?? []);
    const filename = context.filename ?? context.getFilename?.();
    if (!filename || filename === '<input>' || filename === '<text>') return {};

    const base = path.basename(filename);
    if (ignore.has(base)) return {};

    const ext = path.extname(base);
    const stem = stripCompoundSuffixes(ext ? base.slice(0, -ext.length) : base);
    if (!stem || KEBAB_RE.test(stem) || DYNAMIC_SEGMENT_RE.test(stem)) return {};

    const suggestion = stem
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/[_\s]+/g, '-')
      .toLowerCase();

    return {
      Program(node) {
        context.report({
          node,
          messageId: 'notKebab',
          data: { filename: base, suggestion: `${suggestion}${ext}` },
        });
      },
    };
  },
};
