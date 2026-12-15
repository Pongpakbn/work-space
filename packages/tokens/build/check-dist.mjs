#!/usr/bin/env node
// Verifies packages/tokens/dist after `npm run build`. Runs in CI right after the build.
//
//  1. every expected output exists
//  2. no primitive token is emitted anywhere (ADR-003)
//  3. every var(--wds-*) used in CSS/Tailwind is defined
//  4. every brand defines the full color set for light AND dark
//  5. spot-checks resolved values per brand × mode
//  6. TypeScript: generated .d.ts compiles, and primitive names are type errors
//  7. Tailwind v4: semantic utilities compile; default palette/spacing/radius/etc. do not

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { ROOT, MODES, listBrands, buildCascade } from './cascade.mjs';

const PKG = path.join(ROOT, 'packages/tokens');
const DIST = path.join(PKG, 'dist');
const TMP = path.join(PKG, '.check');
const require = createRequire(import.meta.url);
const brands = listBrands();
const failures = [];
const notes = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };
const read = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');

// 1. outputs -----------------------------------------------------------------
const expected = [
  'css/base.css', 'css/locale-th.css', 'css/all-brands.css', 'tailwind/theme.css', 'tailwind/theme-compat.css', 'preset/default.css', 'ts/index.js', 'ts/index.d.ts',
  ...brands.map((b) => `css/${b}.css`),
  ...brands.flatMap((b) => MODES.flatMap((m) => [`json/${b}.${m}.json`, `native/${b}.${m}.json`])),
];
for (const f of expected) check(fs.existsSync(path.join(DIST, f)), `missing dist/${f}`);
if (failures.length) report();

const allCss = read('css/all-brands.css');
const tailwind = read('tailwind/theme.css');
const defined = new Set([...allCss.matchAll(/(--wds-[\w-]+)\s*:/g)].map((m) => m[1]));
const used = new Set([...(allCss + tailwind).matchAll(/var\((--wds-[\w-]+)\)/g)].map((m) => m[1]));

// 2. no primitives -------------------------------------------------------------
const primitiveNames = new Set();
for (const b of brands) for (const t of buildCascade(b, 'light').values()) if (t.layer === 'primitive') primitiveNames.add(`--wds-${t.path.replaceAll('.', '-')}`);
const leaked = [...new Set([...defined, ...used])].filter((n) => primitiveNames.has(n));
check(leaked.length === 0, `primitive tokens emitted: ${leaked.slice(0, 5).join(', ')}`);

// 3. no dangling var() -------------------------------------------------------
const dangling = [...used].filter((n) => !defined.has(n));
check(dangling.length === 0, `var() references with no definition: ${dangling.slice(0, 5).join(', ')}`);

// 4. completeness per brand × mode --------------------------------------------
const blockVars = (css, selector) => {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return null;
  const body = css.slice(start, css.indexOf('}', start));
  return new Set([...body.matchAll(/(--wds-[\w-]+)\s*:/g)].map((m) => m[1]));
};
const reference = blockVars(read('css/default.css'), '[data-brand="default"][data-theme="light"]');
for (const b of brands) for (const m of MODES) {
  const vars = blockVars(read(`css/${b}.css`), `[data-brand="${b}"][data-theme="${m}"]`);
  check(vars !== null, `${b}.css has no ${m} block`);
  if (vars) {
    const missing = [...reference].filter((n) => !vars.has(n));
    check(missing.length === 0, `${b}/${m} is missing ${missing.length} vars, e.g. ${missing[0]}`);
  }
}

// 4b. aliases must be declared on theme scopes, not only :root ------------------
// var() inside a custom property resolves where it's declared; a :root-only alias would freeze
// to the default brand and never follow [data-brand]/[data-theme] scopes.
{
  const base = read('css/base.css');
  const rootOnly = base.slice(base.indexOf(':root {'), base.indexOf('}', base.indexOf(':root {')));
  check(!rootOnly.includes('var('), 'base.css declares var() aliases in the :root-only block (they would not follow theme scopes)');
  check(base.includes(':root, [data-brand], [data-theme], [data-density], [data-contrast], [lang] {'), 'base.css has no alias block for theme/locale scopes');
  check(base.includes('[data-density="comfortable"] {'), 'base.css has no [data-density="comfortable"] reset block');
  check(base.includes('[data-contrast="standard"] {'), 'base.css has no [data-contrast="standard"] reset block');
  for (const b of brands) for (const m of MODES) {
    const css = read(`css/${b}.css`);
    const sel = `[data-brand="${b}"][data-theme="${m}"] {`;
    const body = css.slice(css.indexOf(sel), css.indexOf('}', css.indexOf(sel)));
    const stray = body.match(/--wds-[\w-]+:\s*var\(/);
    check(!stray, `${b}/${m} block has an alias (${stray?.[0]}) that inherits from it would freeze`);
  }
}

// 5. resolved value spot checks ------------------------------------------------
const valueIn = (rel, selector, name) => {
  const css = read(rel);
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? undefined : css.slice(start, css.indexOf('}', start)).match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];
};
const spot = [
  ['css/base.css', ':root, [data-brand], [data-theme], [data-density], [data-contrast], [lang]', '--wds-button-primary-background-default', 'var(--wds-color-action-primary-default)'],
  ['css/locale-th.css', ':lang(th)', '--wds-typography-body-md-line-height', '1.75'],
  ['css/locale-th.css', '[lang]:not(:lang(th))', '--wds-typography-body-md-line-height', '1.5'],
];
for (const [file, sel, name, want] of spot) {
  const got = valueIn(file, sel, name);
  check(got === want, `${file} ${sel} ${name}: expected ${want}, got ${got}`);
}

// 5b. pointer density and the soft control border ---------------------------------
{
  const base = read('css/base.css');
  check(/@media \(pointer: fine\)[^{]*\{[^{]*\{[^}]*--wds-size-control-md: 2\.25rem;[^}]*--wds-size-control-sm: 2rem;/.test(base), 'base.css: pointer: fine must set control md 2.25rem and sm 2rem');
  check(/@media \(pointer: coarse\)[^{]*\{[^{]*\{[^}]*--wds-size-control-sm: 2\.5rem;/.test(base), 'base.css: pointer: coarse must set control sm 2.5rem');
  check(/--wds-size-control-md: 2\.5rem;/.test(base), 'base.css: :root keeps control md at 2.5rem for pointers that are neither fine nor coarse');
  const soft = base.match(/\[data-control-border="soft"\][^{]*\{([^}]*)\}/)?.[1] ?? '';
  check(soft.includes('--wds-color-control-border: var(--wds-color-control-border-soft)'), 'base.css: soft border block must repoint color.control.border');
  check(soft.includes('--wds-button-secondary-border:'), 'base.css: soft border block must re-declare dependent aliases');
  check(/:not\(\[data-contrast="more"\]\)/.test(base), 'base.css: soft border must not apply under data-contrast="more"');
}

// 6. TypeScript ----------------------------------------------------------------
const ts = await import(pathToFileURL(path.join(DIST, 'ts/index.js')).href);
check(ts.vars.color.text.primary === 'var(--wds-color-text-primary)', 'ts vars.color.text.primary');
check(ts.cssVar('button.radius') === 'var(--wds-button-radius)', 'ts cssVar()');
check(ts.vars.typography.body.md.lineHeight === 'var(--wds-typography-body-md-line-height)', 'ts typography vars');
check(!ts.tokens.some((t) => t.startsWith('color.blue') || t.startsWith('space.400')), 'ts tokens contain primitives');

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
fs.writeFileSync(path.join(TMP, 'usage.ts'), `
import { vars, cssVar, type PublicToken, type ColorToken, type Brand } from '../dist/ts/index.js';
const a: string = vars.color.chart.categorical[1];
const b = cssVar('color.text.primary');
const c: ColorToken = 'color.feedback.danger.background';
const d: Brand = 'default';
const e: PublicToken = 'button.primary.background.hover';
// @ts-expect-error primitives are not public tokens
cssVar('color.blue.600');
// @ts-expect-error primitives are not public tokens
const f: PublicToken = 'space.400';
// @ts-expect-error unknown brand
const g: Brand = 'brand-z';
export { a, b, c, d, e, f, g };
`);
try {
  // Own tsconfig with types: [] so unrelated hoisted @types (e.g. @types/mdx from Storybook) can't break the check.
  fs.writeFileSync(path.join(TMP, 'tsconfig.json'), JSON.stringify({ compilerOptions: { noEmit: true, strict: true, module: 'nodenext', moduleResolution: 'nodenext', target: 'es2022', types: [], skipLibCheck: true }, files: ['usage.ts'] }));
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', path.join(TMP, 'tsconfig.json')], { stdio: 'pipe' });
} catch (e) {
  failures.push(`TypeScript check failed:\n${e.stdout?.toString() || e.message}`);
}

// 7. Tailwind v4 ---------------------------------------------------------------
const mustCompile = ['inset-0', 'top-0', 'end-0', 'm-0', 'p-0', 'after:inset-0', 'bg-surface-card', 'text-text-primary', 'bg-action-primary-default', 'hover:bg-action-primary-hover', 'border-border-subtle', 'p-inset-md', 'gap-stack-sm', 'px-layout-gutter', 'h-control-md', 'size-icon-md', 'min-h-touch-target', 'max-w-content', 'rounded-control-md', 'rounded-pill', 'shadow-overlay', 'font-body', 'text-body-md', 'text-heading-lg', 'z-modal', 'duration-fast', 'ease-standard', 'md:p-inset-lg', 'dark:bg-surface-raised', 'outline-focus-ring'];
const mustNotCompile = ['bg-blue-600', 'text-gray-900', 'bg-white', 'p-4', 'gap-2', 'w-64', 'h-10', 'rounded-lg', 'rounded-md', 'shadow-md', 'text-lg', 'text-sm', 'font-sans', 'font-bold', 'leading-6', 'tracking-wide', 'max-w-md'];
const lintOnly = ['bg-[#123456]', 'p-[13px]', 'z-50', 'duration-300', 'opacity-50', 'border-2'];

const cliPkg = require.resolve('@tailwindcss/cli/package.json');
const cliBin = path.join(path.dirname(cliPkg), JSON.parse(fs.readFileSync(cliPkg, 'utf8')).bin.tailwindcss);
fs.writeFileSync(path.join(TMP, 'content.html'), `<div class="${[...mustCompile, ...mustNotCompile, ...lintOnly].join(' ')}"></div>`);
fs.writeFileSync(path.join(TMP, 'app.css'), `@import "tailwindcss" source(none);\n@import "../dist/css/all-brands.css";\n@import "../dist/tailwind/theme.css";\n@source "./content.html";\n`);
try {
  execFileSync(process.execPath, [cliBin, '-i', path.join(TMP, 'app.css'), '-o', path.join(TMP, 'out.css')], { cwd: TMP, stdio: 'pipe' });
  const out = fs.readFileSync(path.join(TMP, 'out.css'), 'utf8');
  const esc = (c) => c.replace(/[:[\]#/.]/g, (ch) => `\\${ch}`);
  const has = (c) => out.includes(`.${esc(c)}`);
  for (const c of mustCompile) check(has(c), `Tailwind did not generate .${c}`);
  for (const c of mustNotCompile) check(!has(c), `Tailwind generated .${c}, a non-token utility that should not exist`);
  const leaks = lintOnly.filter(has);
  notes.push(`Tailwind: ${mustCompile.length} token utilities compile; ${mustNotCompile.length} default utilities blocked by the theme reset`);
  if (leaks.length) notes.push(`Tailwind: still compiles without a theme (must be caught by @pongpakbn/eslint-plugin): ${leaks.join(' ')}`);
  check(out.includes('var(--wds-color-surface-card)'), 'Tailwind utilities do not reference --wds-* vars');

  // Verify tailwind/theme-compat.css keeps Tailwind defaults alongside WDS tokens.
  fs.writeFileSync(path.join(TMP, 'compat.css'), `@import "tailwindcss" source(none);\n@import "../dist/css/all-brands.css";\n@import "../dist/tailwind/theme-compat.css";\n@source "./content.html";\n`);
  execFileSync(process.execPath, [cliBin, '-i', path.join(TMP, 'compat.css'), '-o', path.join(TMP, 'out-compat.css')], { cwd: TMP, stdio: 'pipe' });
  const compatOut = fs.readFileSync(path.join(TMP, 'out-compat.css'), 'utf8');
  for (const c of ['bg-surface-card', 'bg-blue-600', 'p-4']) check(compatOut.includes(`.${esc(c)}`), `theme-compat.css did not generate .${c}`);

  // Verify preset/default.css bundles base + default + locale-th + strict Tailwind theme.
  fs.writeFileSync(path.join(TMP, 'preset.css'), `@import "tailwindcss" source(none);\n@import "../dist/preset/default.css";\n@source "./content.html";\n`);
  execFileSync(process.execPath, [cliBin, '-i', path.join(TMP, 'preset.css'), '-o', path.join(TMP, 'out-preset.css')], { cwd: TMP, stdio: 'pipe' });
  const presetOut = fs.readFileSync(path.join(TMP, 'out-preset.css'), 'utf8');
  check(presetOut.includes('[data-brand="default"][data-theme="dark"]'), 'preset/default.css is missing default dark theme block');
  check(presetOut.includes(':lang(th)'), 'preset/default.css is missing Thai locale block');
  check(presetOut.includes(`.${esc('bg-surface-card')}`), 'preset/default.css did not generate .bg-surface-card');
  check(!presetOut.includes(`.${esc('bg-blue-600')}`), 'preset/default.css leaked default .bg-blue-600');
} catch (e) {
  failures.push(`Tailwind compile failed:\n${e.stderr?.toString() || e.message}`);
}

report();

function report() {
  for (const n of notes) console.log(`info  ${n}`);
  if (failures.length) {
    for (const f of failures) console.error(`error ${f}`);
    console.error(`\n✖ dist check failed (${failures.length})`);
    process.exit(1);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`✔ dist OK — ${defined.size} CSS variables, 0 primitives, 0 dangling var(), ${brands.length * MODES.length} complete theme blocks, TS + Tailwind verified`);
}
