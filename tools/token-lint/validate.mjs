#!/usr/bin/env node
// token-lint — zero-dependency validator for the DTCG token sources.
//
// For every brand x mode combination it:
//   1. merges sources in cascade order (packages/tokens/build/cascade.mjs — shared with the build)
//   2. checks every {reference} resolves and has no cycles
//   3. enforces layer dependency rules (primitive <- semantic <- component)
//   4. enforces brand-file rules (theme files may only override existing
//      semantic/component tokens; brand primitives must fill every slot)
//   5. checks semantic light/dark completeness
//   6. computes WCAG 2.x contrast for every pair in contrast-pairs.json
// and writes docs-ready reports to tools/token-lint/out/.
//
// Usage: node tools/token-lint/validate.mjs [--quiet]
// Exit code 1 on any error. In CI this runs before Style Dictionary.

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT as root, TOKENS, BRANDS, MODES, REF, read, rel, flatten, listBrands, buildCascade } from '../../packages/tokens/build/cascade.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const quiet = process.argv.includes('--quiet');
const brands = listBrands();

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const build = (brand, mode, opts) => buildCascade(brand, mode, opts, err);

function resolver(tokens, label) {
  const cache = new Map();
  const resolvePath = (p, stack = []) => {
    if (cache.has(p)) return cache.get(p);
    if (stack.includes(p)) { err(`[${label}] reference cycle: ${[...stack, p].join(' -> ')}`); return undefined; }
    const t = tokens.get(p);
    if (!t) return undefined;
    const v = resolveValue(t.value, [...stack, p]);
    cache.set(p, v);
    return v;
  };
  const resolveValue = (v, stack) => {
    if (typeof v === 'string') {
      const whole = v.match(/^\{([^}]+)\}$/);
      if (whole) return resolvePath(whole[1], stack);
      return v.replace(REF, (_, r) => String(resolvePath(r, stack)));
    }
    if (Array.isArray(v)) return v.map((x) => resolveValue(x, stack));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveValue(x, stack)]));
    return v;
  };
  return resolvePath;
}

// ---------------------------------------------------------------------------
// Color math (WCAG 2.x relative luminance)
function parseHex(hex) {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex ?? '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
}
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
function contrast(fgHex, bgHex) {
  const fg = parseHex(fgHex), bg = parseHex(bgHex);
  if (!fg || !bg) return null;
  if (bg.a < 1) return NaN;
  const L1 = lum(over(fg, bg)), L2 = lum(bg);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

// ---------------------------------------------------------------------------
const combos = brands.flatMap((brand) => MODES.map((mode) => ({ brand, mode })));
const resolved = {};

for (const { brand, mode } of combos) {
  const label = `${brand}/${mode}`;
  const tokens = build(brand, mode);
  build(brand, mode, { locale: 'th' }); // validates locale overlay refs too
  const resolve = resolver(tokens, label);
  resolved[label] = { tokens, resolve };
  for (const p of tokens.keys()) resolve(p);
}

// Brand slot completeness: every brand fills exactly the default brand's slots.
const slotKeys = (b) => new Set(flatten(read(path.join(BRANDS, b, 'tokens/primitives.tokens.json')), b).map((t) => t.path));
const required = slotKeys('default');
for (const b of brands) {
  const have = slotKeys(b);
  for (const k of required) if (!have.has(k)) err(`[${b}] primitives.tokens.json is missing brand slot "${k}"`);
  for (const k of have) if (!required.has(k)) err(`[${b}] primitives.tokens.json defines unknown slot "${k}" (add it to brands/default first)`);
}

// Mode completeness: light and dark define the same semantic paths.
const modePaths = Object.fromEntries(MODES.map((m) => [m, new Set(flatten(read(path.join(TOKENS, `semantic/${m}.tokens.json`)), m).map((t) => t.path))]));
for (const a of MODES) for (const b of MODES) {
  if (a === b) continue;
  for (const p of modePaths[a]) if (!modePaths[b].has(p)) err(`semantic/${b}.tokens.json is missing "${p}" (defined in ${a})`);
}

// Contrast matrix
const pairsSpec = read(path.join(here, 'contrast-pairs.json')).pairs;
const pairs = pairsSpec.flatMap((p) => {
  const each = p.each ?? [null];
  return each.flatMap((e) => p.bg.map((bg) => ({
    fg: e ? p.fg.replaceAll('$', e) : p.fg,
    bg: e ? bg.replaceAll('$', e) : bg,
    min: p.min,
  })));
});

const labels = combos.map(({ brand, mode }) => `${brand}/${mode}`);
const rows = [];
let failures = 0;
for (const pair of pairs) {
  const cells = labels.map((label) => {
    const { resolve } = resolved[label];
    const fg = resolve(pair.fg), bg = resolve(pair.bg);
    if (fg === undefined || bg === undefined) { failures++; err(`[${label}] contrast pair references missing token ${fg === undefined ? pair.fg : pair.bg}`); return { text: 'n/a', ok: false }; }
    const ratio = contrast(fg, bg);
    if (ratio === null) { failures++; err(`[${label}] non-hex color in pair ${pair.fg} / ${pair.bg}`); return { text: 'n/a', ok: false }; }
    if (Number.isNaN(ratio)) { failures++; err(`[${label}] background ${pair.bg} is translucent — pick an opaque background for contrast pairs`); return { text: 'n/a', ok: false }; }
    const ok = ratio >= pair.min;
    if (!ok) { failures++; err(`[${label}] contrast ${ratio.toFixed(2)}:1 < ${pair.min}:1  ${pair.fg} (${fg}) on ${pair.bg} (${bg})`); }
    return { text: `${ok ? '' : 'FAIL '}${ratio.toFixed(2)}`, ok };
  });
  rows.push({ ...pair, cells });
}

// ---------------------------------------------------------------------------
// Overlays (data-density="compact", data-contrast="more"): validated like any other cell, and the
// contrast overlay must meet its own, higher thresholds ("contrast-more" in contrast-pairs.json).
const overlayResolved = {};
for (const { brand, mode } of combos) {
  build(brand, mode, { overlay: 'density-compact' });
  const label = `${brand}/${mode}/contrast-more`;
  const tokens = build(brand, mode, { overlay: 'contrast-more' });
  const resolve = resolver(tokens, label);
  for (const p of tokens.keys()) resolve(p);
  overlayResolved[label] = resolve;
}
const moreSpec = (read(path.join(here, 'contrast-pairs.json'))['contrast-more'] ?? []).flatMap((p) => {
  const each = p.each ?? [null];
  return each.flatMap((e) => p.bg.map((bg) => ({
    fg: e ? p.fg.replaceAll('$', e) : p.fg,
    bg: e ? bg.replaceAll('$', e) : bg,
    min: p.min,
  })));
});
let moreChecks = 0;
for (const p of moreSpec) for (const label of Object.keys(overlayResolved)) {
  const resolve = overlayResolved[label];
  const fg = resolve(p.fg), bgv = resolve(p.bg);
  const ratio = fg && bgv ? contrast(fg, bgv) : null;
  moreChecks++;
  if (ratio === null || Number.isNaN(ratio)) { failures++; err(`[${label}] cannot compute contrast for ${p.fg} / ${p.bg}`); }
  else if (ratio < p.min) { failures++; err(`[${label}] contrast ${ratio.toFixed(2)}:1 < ${p.min}:1  ${p.fg} (${fg}) on ${p.bg} (${bgv})`); }
}

// ---------------------------------------------------------------------------
// Vocabulary + documentation (tools/token-lint/vocabulary.json)
// Every segment of a public (semantic/component) token name must be a known word, so "danger" can't
// quietly become "error" or "destructive" in one corner. New words are added to vocabulary.json in the
// same PR, which makes naming a reviewed decision. Missing $description is a warning, not an error.
const vocabulary = fs.existsSync(path.join(here, 'vocabulary.json')) ? read(path.join(here, 'vocabulary.json')) : null;
const undocumented = [];
if (vocabulary) {
  const known = new Set([...vocabulary.words, ...(vocabulary.scales ?? [])]);
  for (const t of resolved[labels[0]].tokens.values()) {
    if (t.layer === 'primitive') continue;
    for (const seg of t.path.split('.')) {
      if (!known.has(seg) && !/^\d+$/.test(seg)) err(`naming: "${t.path}" uses "${seg}", which is not in tools/token-lint/vocabulary.json (add it there if it is intentional)`);
    }
    if (!t.description) undocumented.push(t.path);
  }
}
if (undocumented.length) warnings.push(`${undocumented.length} public token(s) have no $description on themselves or any parent group, e.g. ${undocumented.slice(0, 5).join(', ')}`);

// ---------------------------------------------------------------------------
// Reports
const outDir = path.join(here, 'out');
fs.mkdirSync(outDir, { recursive: true });
const short = (p) => p.replace(/^color\./, '');
let md = `# Contrast matrix (generated)\n\nGenerated by \`tools/token-lint/validate.mjs\` from the token sources. Do not edit by hand.\n\n`;
md += `${pairs.length} pairs × ${labels.length} themes = ${pairs.length * labels.length} checks, ${failures} failing.\n\n`;
md += `| Foreground | Background | Min | ${labels.join(' | ')} |\n|---|---|---|${labels.map(() => '---').join('|')}|\n`;
for (const r of rows) md += `| \`${short(r.fg)}\` | \`${short(r.bg)}\` | ${r.min} | ${r.cells.map((c) => c.text).join(' | ')} |\n`;
fs.writeFileSync(path.join(outDir, 'contrast-matrix.md'), md);

// Resolved semantic color table per theme (useful for reviewers / Figma sync)
const semanticColors = [...resolved[labels[0]].tokens.values()].filter((t) => t.layer === 'semantic' && t.type === 'color').map((t) => t.path);
let tbl = `# Resolved semantic colors (generated)\n\n| Token | ${labels.join(' | ')} |\n|---|${labels.map(() => '---').join('|')}|\n`;
for (const p of semanticColors) tbl += `| \`${p}\` | ${labels.map((l) => `\`${resolved[l].resolve(p)}\``).join(' | ')} |\n`;
fs.writeFileSync(path.join(outDir, 'resolved-semantic-colors.md'), tbl);

// ---------------------------------------------------------------------------
const counts = Object.fromEntries(['primitive', 'semantic', 'component'].map((l) => [l, [...resolved[labels[0]].tokens.values()].filter((t) => t.layer === l).length]));
if (!quiet) {
  console.log(`token-lint: ${brands.length} brands × ${MODES.length} modes = ${combos.length} themes`);
  console.log(`tokens per theme: ${counts.primitive} primitive, ${counts.semantic} semantic, ${counts.component} component`);
  console.log(`contrast: ${pairs.length * labels.length} checks, ${failures} failing`);
  console.log(`contrast-more overlay: ${moreChecks} checks`);
  if (vocabulary) console.log(`naming: ${vocabulary.words.length} known words`);
  console.log(`reports: ${rel(path.join(outDir, 'contrast-matrix.md'))}, ${rel(path.join(outDir, 'resolved-semantic-colors.md'))}`);
}
for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of [...new Set(errors)]) console.error(`error ${e}`);
if (errors.length) { console.error(`\n✖ ${new Set(errors).size} error(s)`); process.exit(1); }
console.log('✔ all token checks passed');
