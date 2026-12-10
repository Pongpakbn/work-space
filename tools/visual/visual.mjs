#!/usr/bin/env node
// Visual regression for Storybook stories.
//
//   npm run storybook:build        # produces apps/storybook/storybook-static
//   npm run visual                 # compare against tools/visual/baseline
//   npm run visual:update          # (re)write the baseline
//
// Every story under Components/ and Patterns/ is opened in Chromium in ONE fixed theme (mono, light, Thai)
// and screenshotted at a fixed viewport. Baselines MUST be generated on Linux (the CI runner): font
// rasterisation differs per OS, so a baseline made on Windows/macOS would fail on CI by design.
// The `visual.yml` workflow has an "update" input that regenerates and commits them from CI.
//
// Options: --update  --filter <substring of story id>  --threshold <0..1 pixelmatch, default 0.1>
//          --max-diff-pixels <n, default 50>  --theme brand/mode/locale (default mono/light/th)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const STATIC = path.join(root, 'apps/storybook/storybook-static');
const BASELINE = path.join(here, 'baseline');
const OUT = path.join(here, 'out');

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const update = flag('update');
const filter = opt('filter', '');
const threshold = Number(opt('threshold', '0.1'));
const maxDiffPixels = Number(opt('max-diff-pixels', '50'));
if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
  console.error(`Invalid --threshold value (expected 0..1): ${opt('threshold', '0.1')}`);
  process.exit(2);
}
if (!Number.isFinite(maxDiffPixels) || maxDiffPixels < 0) {
  console.error(`Invalid --max-diff-pixels value (expected >= 0): ${opt('max-diff-pixels', '50')}`);
  process.exit(2);
}
const [brand, mode, locale] = opt('theme', 'mono/light/th').split('/');

if (!fs.existsSync(path.join(STATIC, 'index.json'))) {
  console.error('✖ apps/storybook/storybook-static/index.json not found. Run `npm run storybook:build` first.');
  process.exit(2);
}

const index = JSON.parse(fs.readFileSync(path.join(STATIC, 'index.json'), 'utf8'));
const stories = Object.values(index.entries)
  .filter((e) => e.type === 'story' && /^(components|patterns)-/.test(e.id) && !e.tags?.includes('no-visual') && e.id.includes(filter))
  .map((e) => e.id)
  .sort();

// Tiny static file server for storybook-static.
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };
const STATIC_PREFIX = STATIC.endsWith(path.sep) ? STATIC : `${STATIC}${path.sep}`;
const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const p = path.resolve(STATIC, pathname.replace(/^\/+/, ''));
  const file = (p === STATIC || p.startsWith(STATIC_PREFIX)) && fs.existsSync(p) && fs.statSync(p).isFile() ? p : null;
  if (!file) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

fs.mkdirSync(BASELINE, { recursive: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: mode === 'dark' ? 'dark' : 'light' });
const results = { ok: 0, updated: 0, missing: [], changed: [], flaky: [] };

// Screenshot once the page has stopped changing: shoot until two consecutive shots are identical
// (what Playwright's toHaveScreenshot does). Late layout (a font subset landing, a ResizeObserver
// pass) otherwise gets caught mid-way.
async function stableShot(page) {
  const take = () => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
  let prev = await take();
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(150);
    const next = await take();
    if (next.equals(prev)) return next;
    prev = next;
  }
  return prev;
}

async function shoot(id) {
  const page = await context.newPage();
  const url = `${base}/iframe.html?id=${id}&viewMode=story&globals=brand:${brand};mode:${mode};locale:${locale};layout:single`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('.sb-show-main', { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400); // let play functions and transitions settle (motion is reduced)
  const shot = await stableShot(page);
  await page.close();
  return shot;
}

// null when the shot matches; otherwise what differs, plus the diff image when sizes agree.
function compare(expectedPng, shot) {
  const actual = PNG.sync.read(shot);
  if (expectedPng.width !== actual.width || expectedPng.height !== actual.height) {
    return { label: `size ${expectedPng.width}x${expectedPng.height} → ${actual.width}x${actual.height}`, diff: null };
  }
  const diff = new PNG({ width: actual.width, height: actual.height });
  const n = pixelmatch(expectedPng.data, actual.data, diff.data, actual.width, actual.height, { threshold });
  return n > maxDiffPixels ? { label: `${n} px`, diff } : null;
}

try {
  for (const id of stories) {
    let shot = await shoot(id);

    const file = path.join(BASELINE, `${id}.png`);
    if (update) { fs.writeFileSync(file, shot); results.updated++; continue; }
    if (!fs.existsSync(file)) { results.missing.push(id); fs.writeFileSync(path.join(OUT, `${id}.actual.png`), shot); continue; }

    const expected = PNG.sync.read(fs.readFileSync(file));
    let problem = compare(expected, shot);
    if (problem) {
      // One retry in a fresh page before calling it a change. A real change differs both times; a
      // run-to-run wobble (seen on CI: the last axis label of Chart Line 1px off, then fine on re-run)
      // does not, and is reported as flaky instead of failing the build.
      const first = problem.label;
      shot = await shoot(id);
      problem = compare(expected, shot);
      if (!problem) { results.flaky.push(`${id} (first try ${first})`); results.ok++; continue; }
    }
    if (problem) {
      results.changed.push(`${id} (${problem.label})`);
      fs.writeFileSync(path.join(OUT, `${id}.actual.png`), shot);
      if (problem.diff) fs.writeFileSync(path.join(OUT, `${id}.diff.png`), PNG.sync.write(problem.diff));
    } else results.ok++;
  }
} finally {
  await browser.close();
  server.close();
}

if (update) { console.log(`✔ visual: wrote ${results.updated} baseline image(s) to tools/visual/baseline (${brand}/${mode}/${locale})`); process.exit(0); }
console.log(`visual: ${stories.length} stories — ${results.ok} match, ${results.changed.length} changed, ${results.missing.length} without baseline`);
for (const f of results.flaky) console.warn(`  flaky    ${f}: matched on retry`);
for (const c of results.changed) console.error(`  changed  ${c}`);
for (const m of results.missing) console.error(`  missing  ${m}`);
if (results.changed.length || results.missing.length) {
  console.error('\n✖ visual regression. Diffs are in tools/visual/out/. If the change is intended, run the "Visual regression" workflow with update=true (baselines must be made on Linux).');
  process.exit(1);
}
console.log('✔ visual regression: no differences');
