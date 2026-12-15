#!/usr/bin/env node
// @pongpakbn/tokens build — Style Dictionary v5 (DTCG mode) over the brand × mode matrix.
//
// Style Dictionary parses, merges (cascade order from cascade.mjs), resolves references and applies
// value transforms. The WDS formats below assemble the per-cell results into:
//
//   dist/css/base.css           :root — every public token's default value (default brand, light)
//   dist/css/<brand>.css        [data-brand] block (brand-variable tokens) + light/dark blocks
//   dist/css/locale-th.css      :lang(th) typography overrides + reset for explicit non-Thai [lang]
//   dist/css/all-brands.css     everything, for Storybook/docs
//   dist/tailwind/theme.css     Tailwind v4 @theme inline (defaults reset) + @utility roles
//   dist/ts/index.js|.d.ts      token name unions, `vars` map of var() strings, cssVar()
//   dist/json/<brand>.<mode>.json   flat resolved values (docs, Figma sync, reviewers)
//   dist/native/<brand>.<mode>.json nested resolved values, px numbers (React Native, tooling)
//   dist/native/compose/*.kt, dist/native/ios/*.swift   Style Dictionary built-in native formats
//
// Rules applied (see docs/architecture/03 + 04):
//   - Primitives are never emitted (ADR-003). Public = semantic + component layers.
//   - A public token whose value is exactly one reference to another public token is emitted as
//     var(--wds-<ref>) so it follows theme/brand/locale changes at runtime. Everything else is
//     emitted as the resolved value.
//   - Composite typography expands to -font-family/-font-size/-font-weight/-line-height/-letter-spacing.

import fs from 'node:fs';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { ROOT, MODES, WHOLE_REF, listBrands, sourcesFor, buildCascade, isPublic } from './cascade.mjs';

const PREFIX = 'wds';
const DIST = path.join(ROOT, 'packages/tokens/dist');
const TYPO_PROPS = { fontFamily: 'font-family', fontSize: 'font-size', fontWeight: 'font-weight', lineHeight: 'line-height', letterSpacing: 'letter-spacing' };
const CSS_TRANSFORMS = ['name/kebab', 'color/css', 'fontFamily/css', 'cubicBezier/css', 'shadow/css/shorthand'];

const varName = (p) => `--${PREFIX}-${p.replaceAll('.', '-')}`;
const cssVarRef = (p) => `var(${varName(p)})`;

// ---------------------------------------------------------------------------
// 1. Resolve every cell with Style Dictionary
// ---------------------------------------------------------------------------
const errors = [];
const brands = listBrands();

async function resolveCell(brand, mode, opts = {}) {
  const cascade = buildCascade(brand, mode, opts, (e) => errors.push(e));
  const sd = new StyleDictionary({
    usesDtcg: true,
    source: sourcesFor(brand, mode, opts).map((s) => s.file),
    log: { verbosity: 'silent', warnings: 'disabled', errors: { brokenReferences: 'throw' } },
    platforms: { css: { prefix: PREFIX, transforms: CSS_TRANSFORMS } },
  });
  const { allTokens } = await sd.getPlatformTokens('css');
  const tokens = new Map();
  for (const t of allTokens) {
    const p = t.path.join('.');
    const meta = cascade.get(p);
    if (!meta) { errors.push(`[${brand}/${mode}] Style Dictionary produced "${p}" which the cascade does not know`); continue; }
    tokens.set(p, { path: p, type: t.$type, value: t.$value, original: t.original.$value, layer: meta.layer, modeDependent: meta.modeDependent });
  }
  return { brand, mode, tokens, sd };
}

const cells = {};
for (const brand of brands) for (const mode of MODES) cells[`${brand}/${mode}`] = await resolveCell(brand, mode);
const thCell = await resolveCell('default', 'light', { locale: 'th' });
const densityCell = await resolveCell('default', 'light', { overlay: 'density-compact' });
const contrastCells = {};
for (const brand of brands) for (const mode of MODES) contrastCells[`${brand}/${mode}`] = await resolveCell(brand, mode, { overlay: 'contrast-more' });
if (errors.length) fail(errors);

// ---------------------------------------------------------------------------
// 2. Turn tokens into CSS declarations
// ---------------------------------------------------------------------------
const fmt = (v) => (Array.isArray(v) ? v.join(', ') : String(v));

/** @returns {Array<[name: string, value: string, token: object]>} */
function declarations(token, tokens) {
  const whole = typeof token.original === 'string' ? token.original.match(WHOLE_REF) : null;
  const target = whole && tokens.get(whole[1]);
  const aliasOfPublic = target && isPublic(target);

  if (token.type === 'typography') {
    return Object.entries(TYPO_PROPS).map(([prop, suffix]) => {
      const name = `${varName(token.path)}-${suffix}`;
      if (aliasOfPublic) return [name, `var(${varName(target.path)}-${suffix})`, token];
      const sub = token.original?.[prop];
      const subRef = typeof sub === 'string' && sub.match(WHOLE_REF);
      if (subRef && isPublic(tokens.get(subRef[1]))) return [name, cssVarRef(subRef[1]), token];
      return [name, fmt(token.value[prop]), token];
    });
  }
  if (aliasOfPublic) return [[varName(token.path), cssVarRef(target.path), token]];
  return [[varName(token.path), fmt(token.value), token]];
}

/** Map<varName, { value, modeDependent, path, type }> of all public declarations in a cell. */
function cellDecls(cell) {
  const out = new Map();
  for (const t of cell.tokens.values()) {
    if (!isPublic(t)) continue;
    for (const [name, value] of declarations(t, cell.tokens)) out.set(name, { value, modeDependent: t.modeDependent, path: t.path, type: t.type });
  }
  return out;
}

const decls = Object.fromEntries(Object.entries(cells).map(([k, c]) => [k, cellDecls(c)]));
const staticOf = (k) => new Map([...decls[k]].filter(([, d]) => !d.modeDependent));
const modalOf = (k) => new Map([...decls[k]].filter(([, d]) => d.modeDependent));

// Mode-independent declarations must not differ between a brand's light and dark cells
// (cascade.mjs forbids per-mode files from touching them; this is a belt-and-braces check).
for (const brand of brands) {
  const [a, b] = MODES.map((m) => staticOf(`${brand}/${m}`));
  for (const [name, d] of a) if (b.get(name)?.value !== d.value) errors.push(`[${brand}] ${name} differs between modes but is not mode-dependent`);
}

// Brand-variable = mode-independent declarations whose value differs between any two brands.
// They go into every [data-brand] block (so nested brand scopes reset correctly).
const brandVariable = new Set();
const baseStatic = staticOf('default/light');
for (const brand of brands) for (const [name, d] of staticOf(`${brand}/light`)) if (baseStatic.get(name)?.value !== d.value) brandVariable.add(name);

// Locale overlay = declarations that differ under :lang(th).
const thDecls = cellDecls(thCell);
const localeDiff = new Map([...thDecls].filter(([name, d]) => baseStatic.get(name) && baseStatic.get(name).value !== d.value));

// Density overlay = declarations that differ under compact. (Default brand/light cell is the reference:
// density tokens are mode-independent and the same in every brand.)
const densityDiff = new Map([...cellDecls(densityCell)].filter(([name, d]) => baseStatic.get(name) && baseStatic.get(name).value !== d.value));

// Contrast overlay: mode-independent differences (focus width) are brand-independent -> one block;
// color differences are per brand × mode.
const contrastStatic = new Map([...cellDecls(contrastCells['default/light'])].filter(([name, d]) => !d.modeDependent && baseStatic.get(name) && baseStatic.get(name).value !== d.value));
const contrastModal = (brand, mode) => new Map([...cellDecls(contrastCells[`${brand}/${mode}`])].filter(([name, d]) => d.modeDependent && decls[`${brand}/${mode}`].get(name)?.value !== d.value));
if (errors.length) fail(errors);

// ---------------------------------------------------------------------------
// 3. Write CSS
// ---------------------------------------------------------------------------
const banner = (what) => `/**\n * @pongpakbn/tokens — ${what}\n * GENERATED by packages/tokens/build/build.mjs from DTCG sources. Do not edit.\n */\n`;
const block = (selector, entries, extra = []) =>
  `  ${selector} {\n${[...extra, ...[...entries].map(([n, d]) => `${n}: ${d.value};`)].map((l) => `    ${l}`).join('\n')}\n  }\n`;
const layer = (body) => `@layer wds.tokens {\n${body}}\n`;
const sortByName = (m) => new Map([...m].sort(([a], [b]) => a.localeCompare(b)));

function write(rel, content) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  written.push(rel);
}
const written = [];
// dist/ is overwritten in place, never deleted up front: a dev server watching the package (the
// Workspace's `next dev` imports dist/css/*.css) would otherwise see the files vanish mid-build,
// and Turbopack caches that miss on disk until its cache is removed. Files this build no longer
// writes are removed at the end (see removeStale). A failed build leaves the last good dist/.

// base.css: full default fallback on :root (static + default light colors) so a page without
// data-* attributes still renders the default light theme.
//
// Alias declarations (values containing var()) are split out and re-declared on EVERY theme scope.
// A custom property's var() is resolved on the element that declares it and the *resolved* value
// is inherited. Declared only on :root, `--wds-button-primary-background-default:
// var(--wds-color-action-primary-default)` would freeze to the default brand's blue, and a
// [data-brand="default"] scope would never see teal buttons. Found in the theme preview.
const ALIAS_SCOPES = ':root, [data-brand], [data-theme], [data-density], [data-contrast], [lang]';
const rootAll = new Map([...baseStatic, ...modalOf('default/light')]);
const rootRaw = new Map([...rootAll].filter(([, d]) => !d.value.includes('var(')));
const rootAliases = new Map([...rootAll].filter(([, d]) => d.value.includes('var(')));
const densityReset = new Map([...densityDiff].map(([n]) => [n, baseStatic.get(n)]));
const contrastReset = new Map([...contrastStatic].map(([n]) => [n, baseStatic.get(n)]));
// Soft control border (opt-in, data-control-border="soft"): control boundaries use color.control.border-soft
// (about 1.5:1, below WCAG 1.4.11). Every alias that resolves to a repointed token is re-declared in the same block,
// because a var() is resolved where it is declared. Never applied under data-contrast="more".
const softTargets = new Map([['--wds-color-control-border', 'var(--wds-color-control-border-soft)'], ['--wds-color-action-secondary-border', 'var(--wds-color-control-border-soft)']]);
const softBlock = new Map([...softTargets].map(([name, value]) => [name, { value }]));
for (let grew = true; grew;) {
  grew = false;
  for (const [name, d] of rootAliases) {
    const ref = d.value.match(/^var\((--[\w-]+)\)$/)?.[1];
    if (ref && softBlock.has(ref) && !softBlock.has(name)) { softBlock.set(name, { value: d.value }); grew = true; }
  }
}
const SOFT = '[data-control-border="soft"][data-control-border="soft"]:not([data-contrast="more"])';

// Density by pointer (default behavior): precise pointers (mouse, trackpad) get 36/32px controls, touch keeps
// 40px md and raises sm from 32 to 40px. Compact density and any explicit data-density="compact" still win.
const POINTER_SCOPE = ':root:not([data-density="compact"]), [data-density="comfortable"]';
const pointerCss =
  `  @media (pointer: fine) {\n    ${POINTER_SCOPE} {\n      --wds-size-control-md: 2.25rem;\n      --wds-size-control-sm: 2rem;\n    }\n  }\n` +
  `  @media (pointer: coarse) {\n    ${POINTER_SCOPE} {\n      --wds-size-control-sm: 2.5rem;\n    }\n  }\n`;
const baseCss =
  banner('base: default values for every public token, plus density/motion overlays') +
  layer(
    block(':root', sortByName(rootRaw), ['color-scheme: light;']) +
    `  /* aliases: re-resolved inside every theme scope (see build.mjs) */\n` +
    block(ALIAS_SCOPES, sortByName(rootAliases)) +
    block('[data-density="compact"]', sortByName(densityDiff)) +
    block('[data-density="comfortable"]', sortByName(densityReset)) +
    block('[data-contrast="more"]', sortByName(contrastStatic)) +
    block('[data-contrast="standard"]', sortByName(contrastReset)) +
    block(SOFT, sortByName(softBlock)) +
    pointerCss +
    block('[data-motion="reduce"]', motionZero()) +
    `  @media (prefers-reduced-motion: reduce) {\n${block(':root:not([data-motion="full"])', motionZero()).replace(/^/gm, '  ')}  }\n`,
  );
write('css/base.css', baseCss);

function motionZero() {
  return new Map([...baseStatic].filter(([n, d]) => d.path.startsWith('motion.duration.') && !d.path.endsWith('.deliberate')).map(([n, d]) => [n, { ...d, value: '0ms' }]));
}

const brandCss = {};
for (const brand of brands) {
  const own = staticOf(`${brand}/light`);
  const brandBlock = new Map([...own].filter(([n]) => brandVariable.has(n)));
  let body = brandBlock.size ? block(`[data-brand="${brand}"]`, sortByName(brandBlock)) : '';
  for (const mode of MODES) {
    body += block(`[data-brand="${brand}"][data-theme="${mode}"]`, sortByName(modalOf(`${brand}/${mode}`)), [`color-scheme: ${mode};`]);
  }
  // Increased-contrast overlay: higher specificity than the theme block, so it wins regardless of order.
  for (const mode of MODES) {
    const m = contrastModal(brand, mode);
    if (m.size) body += block(`[data-brand="${brand}"][data-theme="${mode}"][data-contrast="more"]`, sortByName(m));
  }
  brandCss[brand] = banner(`brand "${brand}": brand-scoped tokens + light/dark themes`) + layer(body);
  write(`css/${brand}.css`, brandCss[brand]);
}

const resetForOtherLangs = new Map([...localeDiff].map(([n]) => [n, baseStatic.get(n)]));
const localeCss =
  banner('Thai script overrides. Load after base.css.') +
  layer(block(':lang(th)', sortByName(localeDiff)) + block('[lang]:not(:lang(th))', sortByName(resetForOtherLangs)));
write('css/locale-th.css', localeCss);

write('css/all-brands.css', [baseCss, ...brands.map((b) => brandCss[b]), localeCss].join('\n'));

// ---------------------------------------------------------------------------
// 4. Tailwind v4 theme
// ---------------------------------------------------------------------------
const defaultTokens = cells['default/light'].tokens;
const publicTokens = [...defaultTokens.values()].filter(isPublic).sort((a, b) => a.path.localeCompare(b.path));
const strip = (p, prefix) => p.slice(prefix.length).replaceAll('.', '-');

const themeVars = [];
const utilities = [];
for (const t of publicTokens) {
  const p = t.path;
  if (t.layer === 'component') continue;                       // component tokens are for @pongpakbn/ui internals
  if (p.startsWith('color.')) themeVars.push([`--color-${strip(p, 'color.')}`, cssVarRef(p)]);
  else if (p.startsWith('space.')) themeVars.push([`--spacing-${strip(p, 'space.')}`, cssVarRef(p)]);
  else if (p.startsWith('size.control.') || p.startsWith('size.icon.')) themeVars.push([`--spacing-${strip(p, 'size.')}`, cssVarRef(p)]);
  else if (p === 'size.touch-target') themeVars.push(['--spacing-touch-target', cssVarRef(p)]);
  else if (p.startsWith('size.container.')) themeVars.push([`--container-${strip(p, 'size.container.')}`, cssVarRef(p)]);
  else if (p.startsWith('radius.')) themeVars.push([`--radius-${strip(p, 'radius.')}`, cssVarRef(p)]);
  else if (p.startsWith('elevation.')) themeVars.push([`--shadow-${strip(p, 'elevation.')}`, cssVarRef(p)]);
  else if (p.startsWith('typography.family.')) themeVars.push([`--font-${strip(p, 'typography.family.')}`, cssVarRef(p)]);
  else if (p.startsWith('motion.easing.')) themeVars.push([`--ease-${strip(p, 'motion.easing.')}`, cssVarRef(p)]);
  else if (p.startsWith('typography.') && t.type === 'typography') {
    const n = varName(p);
    // font-weight reads Tailwind's --tw-font-weight first (set by font-normal / font-bold, which exist when the theme is not
    // reset, e.g. theme-compat.css), so an explicit font-* class overrides the role's weight whatever the CSS order.
    const decl = (s) => (s === 'font-weight' ? `  ${s}: var(--tw-font-weight, var(${n}-${s}));` : `  ${s}: var(${n}-${s});`);
    utilities.push(`@utility text-${strip(p, 'typography.')} {\n${Object.values(TYPO_PROPS).map(decl).join('\n')}\n}`);
  } else if (p.startsWith('layer.')) utilities.push(`@utility z-${strip(p, 'layer.')} {\n  z-index: ${cssVarRef(p)};\n}`);
  else if (p.startsWith('motion.duration.')) utilities.push(`@utility duration-${strip(p, 'motion.duration.')} {\n  transition-duration: ${cssVarRef(p)};\n}`);
}
// Breakpoints: the one primitive group exposed, as raw values (media queries can't read var()).
const breakpoints = [...defaultTokens.values()].filter((t) => t.path.startsWith('breakpoint.')).map((t) => [`--breakpoint-${strip(t.path, 'breakpoint.')}`, t.value]);

const themeBody = () =>
  themeVars.map(([n, v]) => `  ${n}: ${v};`).join('\n') + '\n\n' +
  breakpoints.map(([n, v]) => `  ${n}: ${v};`).join('\n') +
  `\n}\n\n@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));\n\n` +
  utilities.join('\n\n') + '\n';

const tailwindCss =
  banner('Tailwind CSS v4 theme. Import after tailwindcss and the token CSS.') +
  `@theme inline {\n` +
  `  /* Start from nothing: no default palette, numeric spacing, radius, shadows, fonts or type scale. */\n  --*: initial;\n\n` +
  `  /* Preflight defaults */\n` +
  `  --default-font-family: ${cssVarRef('typography.family.body')};\n` +
  `  --default-mono-font-family: ${cssVarRef('typography.family.mono')};\n` +
  `  --default-transition-duration: ${cssVarRef('motion.duration.fast')};\n` +
  `  --default-transition-timing-function: ${cssVarRef('motion.easing.standard')};\n\n` +
  `  /* Zero is a constant, not a design decision: keeps inset-0, m-0, p-0, top-0 … working after the reset. */\n` +
  `  --spacing-0: 0px;\n\n` +
  themeBody();
write('tailwind/theme.css', tailwindCss);

// Compat theme (migration only): same WDS tokens, but Tailwind's default palette/spacing/radius stay
// available (no `--*: initial`, no preflight overrides) so existing pages (bg-blue-600, p-4) keep
// rendering while new pages move to WDS utilities one at a time.
const tailwindCompatCss =
  banner('Tailwind CSS v4 COMPAT theme (migration only). Keeps Tailwind defaults alongside WDS tokens.') +
  `@theme inline {\n` +
  `  /* No reset: default utilities (bg-blue-600, p-4, rounded-lg, …) keep working. */\n\n` +
  themeBody();
write('tailwind/theme-compat.css', tailwindCompatCss);

// Single-import preset (base + default brand + Thai locale + strict Tailwind theme).
{
  const presetCss =
    banner('preset: base + default brand + locale-th + strict Tailwind theme') +
    [baseCss, brandCss.default, localeCss, tailwindCss].join('\n');
  write('preset/default.css', presetCss);
}

// ---------------------------------------------------------------------------
// 5. TypeScript
// ---------------------------------------------------------------------------
const varsTree = {};
for (const t of publicTokens) {
  const segs = t.path.split('.');
  let node = varsTree;
  for (const s of segs.slice(0, -1)) node = node[s] ??= {};
  node[segs.at(-1)] = t.type === 'typography'
    ? Object.fromEntries(Object.entries(TYPO_PROPS).map(([k, s]) => [k, `var(${varName(t.path)}-${s})`]))
    : cssVarRef(t.path);
}
const category = (t) => (t.layer === 'component' ? 'Component' : { color: 'Color', space: 'Space', size: 'Size', radius: 'Radius', typography: 'Typography', elevation: 'Elevation', motion: 'Motion', layer: 'Layer' }[t.path.split('.')[0]] ?? 'Other');
const byCat = {};
for (const t of publicTokens) (byCat[category(t)] ??= []).push(t.path);
const union = (xs) => xs.map((x) => `'${x}'`).join('\n  | ');

write('ts/index.js',
  `// GENERATED by packages/tokens/build/build.mjs. Do not edit.\n` +
  `export const brands = ${JSON.stringify(brands)};\n` +
  `export const modes = ${JSON.stringify(MODES)};\n` +
  `export const tokens = ${JSON.stringify(publicTokens.map((t) => t.path), null, 2)};\n` +
  `export const vars = ${JSON.stringify(varsTree, null, 2)};\n` +
  `export function cssVar(token) {\n  return 'var(--${PREFIX}-' + token.replaceAll('.', '-') + ')';\n}\n`);

write('ts/index.d.ts',
  `// GENERATED by packages/tokens/build/build.mjs. Do not edit.\n` +
  `export type Brand = ${brands.map((b) => `'${b}'`).join(' | ')};\n` +
  `export type Mode = ${MODES.map((m) => `'${m}'`).join(' | ')};\n\n` +
  Object.entries(byCat).map(([c, xs]) => `export type ${c}Token =\n  | ${union(xs)};\n`).join('\n') +
  `\nexport type PublicToken = ${Object.keys(byCat).map((c) => `${c}Token`).join(' | ')};\n\n` +
  `export declare const brands: readonly Brand[];\nexport declare const modes: readonly Mode[];\nexport declare const tokens: readonly PublicToken[];\n` +
  `export declare const vars: ${JSON.stringify(varsTree, null, 2)};\n` +
  `export declare function cssVar<T extends PublicToken>(token: T): \`var(--${PREFIX}-\${string})\`;\n`);

// ---------------------------------------------------------------------------
// 6. JSON (flat, resolved) and native outputs
// ---------------------------------------------------------------------------
// Native sizes: Style Dictionary's built-in size/swift/remToCGFloat and size/compose/remToDp treat
// every dimension as rem ("1px" border → 16pt). Ours converts rem × 16 and px × 1.
const toPoints = (v) => (/rem$/.test(v) ? parseFloat(v) * 16 : parseFloat(v));
StyleDictionary.registerTransform({
  name: 'wds/size/swift', type: 'value', filter: (t) => t.$type === 'dimension',
  transform: (t) => `CGFloat(${toPoints(t.$value).toFixed(2)})`,
});
StyleDictionary.registerTransform({
  name: 'wds/size/compose', type: 'value', filter: (t) => t.$type === 'dimension',
  transform: (t) => `${toPoints(t.$value).toFixed(2)}.dp`,
});

const remToPx = (v) => (typeof v === 'string' && /^-?[\d.]+rem$/.test(v) ? parseFloat(v) * 16 : typeof v === 'string' && /^-?[\d.]+px$/.test(v) ? parseFloat(v) : v);
const pascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());

for (const [key, cell] of Object.entries(cells)) {
  const pub = [...cell.tokens.values()].filter(isPublic).sort((a, b) => a.path.localeCompare(b.path));
  write(`json/${cell.brand}.${cell.mode}.json`, JSON.stringify(Object.fromEntries(pub.map((t) => [t.path, t.value])), null, 2) + '\n');

  const nested = {};
  for (const t of pub) {
    const segs = t.path.split('.');
    let node = nested;
    for (const s of segs.slice(0, -1)) node = node[s] ??= {};
    node[segs.at(-1)] = t.type === 'typography' ? Object.fromEntries(Object.entries(t.value).map(([k, v]) => [k, remToPx(v)])) : remToPx(t.value);
  }
  write(`native/${cell.brand}.${cell.mode}.json`, JSON.stringify(nested, null, 2) + '\n');

  // Style Dictionary built-in native formats (colors + dimensions; composites are not portable 1:1).
  const name = `${pascal(cell.brand)}${pascal(cell.mode)}Tokens`;
  const publicPaths = new Set(pub.map((t) => t.path));
  const nativeFilter = (t) => publicPaths.has(t.path.join('.')) && ['color', 'dimension'].includes(t.$type);
  const sd = await cell.sd.extend({
    platforms: {
      compose: {
        transforms: ['attribute/cti', 'name/camel', 'color/composeColor', 'wds/size/compose'],
        buildPath: path.join(DIST, 'native/compose') + path.sep,
        files: [{ destination: `${name}.kt`, format: 'compose/object', filter: nativeFilter, options: { className: name, packageName: 'design.wds.tokens' } }],
      },
      ios: {
        transforms: ['attribute/cti', 'name/camel', 'color/UIColorSwift', 'wds/size/swift'],
        buildPath: path.join(DIST, 'native/ios') + path.sep,
        files: [{ destination: `${name}.swift`, format: 'ios-swift/class.swift', filter: nativeFilter, options: { className: name, import: ['UIKit'] } }],
      },
    },
  });
  await sd.buildPlatform('compose');
  await sd.buildPlatform('ios');
  written.push(`native/compose/${name}.kt`, `native/ios/${name}.swift`);
}

// ---------------------------------------------------------------------------
removeStale();
function removeStale() {
  const keep = new Set(written.map((f) => path.normalize(f)));
  const entries = fs.readdirSync(DIST, { recursive: true }).map(String);
  for (const f of entries) {
    const file = path.join(DIST, f);
    if (fs.statSync(file).isFile() && !keep.has(path.normalize(f))) fs.rmSync(file);
  }
  for (const d of entries.sort((a, b) => b.length - a.length)) {
    const dir = path.join(DIST, d);
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  }
}

const kb = (rel) => (fs.statSync(path.join(DIST, rel)).size / 1024).toFixed(1);
console.log(`@pongpakbn/tokens: built ${brands.length} brands × ${MODES.length} modes from ${publicTokens.length} public tokens`);
console.log(`  brand-variable tokens: ${brandVariable.size}   locale-th overrides: ${localeDiff.size}`);
for (const f of written.filter((f) => f.startsWith('css/') || f.startsWith('tailwind/') || f.startsWith('preset/') || f.startsWith('ts/'))) console.log(`  dist/${f.padEnd(28)} ${kb(f).padStart(6)} KB`);
console.log(`  dist/json/*.json, dist/native/{*.json, compose/*.kt, ios/*.swift}: ${written.filter((f) => /^(json|native)\//.test(f)).length} files`);

function fail(list) {
  for (const e of [...new Set(list)]) console.error(`error ${e}`);
  console.error(`\n✖ token build failed (${new Set(list).size} error(s))`);
  process.exit(1);
}
