// Shared cascade model — the single definition of source order and layer rules.
// Used by tools/token-lint/validate.mjs (validation) and build/build.mjs (Style Dictionary).
// Zero dependencies on purpose so token-lint stays install-free.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../../..');
export const TOKENS = path.join(ROOT, 'packages/tokens/src');
export const BRANDS = path.join(ROOT, 'packages/brands');
export const MODES = ['light', 'dark'];
export const LAYERS = ['primitive', 'semantic', 'component'];

/** Which layers a token of a given layer may reference. */
export const ALLOWED = {
  primitive: ['primitive'],
  semantic: ['primitive', 'semantic'],
  component: ['semantic', 'component'],
};

const ls = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith('.tokens.json')).sort().map((f) => path.join(dir, f))
    : [];
const opt = (f) => (fs.existsSync(f) ? [f] : []);
export const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const rel = (f) => path.relative(ROOT, f).replaceAll('\\', '/');

/** Brands = folders under packages/brands with a tokens/primitives.tokens.json. `default` first. */
export function listBrands() {
  const all = fs
    .readdirSync(BRANDS)
    .filter((b) => fs.existsSync(path.join(BRANDS, b, 'tokens/primitives.tokens.json')))
    .sort();
  return ['default', ...all.filter((b) => b !== 'default')].filter((b) => all.includes(b));
}

/**
 * Cascade order for one brand × mode cell. Later sources override earlier ones.
 * layer: layer of tokens *first defined* in this file.
 * 'override' files may only redefine existing semantic/component tokens;
 * 'override-mode' files may only redefine mode-dependent (color/elevation) tokens.
 */
export const OVERLAYS = ['density-compact', 'contrast-more'];

export function sourcesFor(brand, mode, { locale, overlay } = {}) {
  const b = (f) => path.join(BRANDS, brand, 'tokens', f);
  return [
    ...ls(path.join(TOKENS, 'primitives')).map((file) => ({ file, layer: 'primitive' })),
    { file: b('primitives.tokens.json'), layer: 'primitive' },
    { file: path.join(TOKENS, 'semantic/base.tokens.json'), layer: 'semantic' },
    { file: path.join(TOKENS, `semantic/${mode}.tokens.json`), layer: 'semantic', modeFile: true },
    ...(locale ? opt(path.join(TOKENS, `semantic/locale-${locale}.tokens.json`)) : []).map((file) => ({ file, layer: 'semantic', localeFile: true })),
    ...ls(path.join(TOKENS, 'components')).map((file) => ({ file, layer: 'component' })),
    ...opt(b('theme.tokens.json')).map((file) => ({ file, layer: 'override' })),
    ...opt(b(`theme.${mode}.tokens.json`)).map((file) => ({ file, layer: 'override-mode' })),
    // Overlays (docs 04 §4.1) are applied last and, like brand themes, may only override existing tokens.
    ...(overlay === 'density-compact' ? opt(path.join(TOKENS, 'semantic/density-compact.tokens.json')).map((file) => ({ file, layer: 'override' })) : []),
    ...(overlay === 'contrast-more' ? [
      ...opt(path.join(TOKENS, 'semantic/contrast-more.tokens.json')).map((file) => ({ file, layer: 'override' })),
      ...opt(path.join(TOKENS, `semantic/contrast-more.${mode}.tokens.json`)).map((file) => ({ file, layer: 'override-mode' })),
    ] : []),
  ];
}

/** Flatten a DTCG tree into token records, inheriting group $type (and group $description below file root). */
export function flatten(node, file, prefix = [], inheritedType, inheritedDescription) {
  const out = [];
  const type = node.$type ?? inheritedType;
  const description = prefix.length > 0 ? (node.$description ?? inheritedDescription) : undefined;
  if (Object.prototype.hasOwnProperty.call(node, '$value')) {
    out.push({ path: prefix.join('.'), value: node.$value, type, description, file, deprecated: node.$deprecated });
    return out;
  }
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$') || typeof v !== 'object' || v === null) continue;
    out.push(...flatten(v, file, [...prefix, k], type, description));
  }
  return out;
}

export const REF = /\{([^}]+)\}/g;
export const WHOLE_REF = /^\{([^}]+)\}$/;
export function refsIn(v) {
  if (typeof v === 'string') return [...v.matchAll(REF)].map((m) => m[1]);
  if (Array.isArray(v)) return v.flatMap(refsIn);
  if (v && typeof v === 'object') return Object.values(v).flatMap(refsIn);
  return [];
}

/**
 * Merge one cell and enforce structural rules.
 * Returns Map<path, { path, value, type, file, layer, modeDependent, override }>.
 * Every token keeps the layer of its FIRST definition, so a brand override of
 * color.action.primary.default is still a semantic token.
 */
export function buildCascade(brand, mode, opts = {}, err = () => {}) {
  const tokens = new Map();
  const label = `${brand}/${mode}`;
  for (const src of sourcesFor(brand, mode, opts)) {
    for (const t of flatten(read(src.file), rel(src.file))) {
      const existing = tokens.get(t.path);
      if (src.layer === 'override' || src.layer === 'override-mode') {
        if (!existing) { err(`[${brand}] ${t.file}: "${t.path}" does not exist — brand theme files may only override existing tokens`); continue; }
        if (existing.layer === 'primitive') { err(`[${brand}] ${t.file}: "${t.path}" is a primitive — put brand values in primitives.tokens.json`); continue; }
        if (src.layer === 'override-mode' && !existing.modeDependent) { err(`[${brand}] ${t.file}: "${t.path}" is mode-independent — override it in theme.tokens.json, not a per-mode file`); continue; }
        tokens.set(t.path, { ...t, type: t.type ?? existing.type, layer: existing.layer, modeDependent: existing.modeDependent, override: true });
      } else {
        if (existing && existing.layer !== src.layer) err(`[${label}] ${t.file}: "${t.path}" redefines a ${existing.layer} token from ${existing.file}`);
        tokens.set(t.path, {
          ...t,
          layer: src.layer,
          modeDependent: existing ? existing.modeDependent : Boolean(src.modeFile),
        });
      }
    }
  }
  for (const t of tokens.values()) {
    for (const r of refsIn(t.value)) {
      const target = tokens.get(r);
      if (!target) { err(`[${label}] ${t.file}: "${t.path}" references missing token {${r}}`); continue; }
      if (!ALLOWED[t.layer].includes(target.layer)) {
        err(`[${label}] ${t.file}: ${t.layer} token "${t.path}" may not reference ${target.layer} token {${r}}`);
      }
    }
  }
  return tokens;
}

/** Public = emitted to CSS/Tailwind/TS. Primitives are never public (ADR-003). */
export const isPublic = (t) => t && t.layer !== 'primitive';
