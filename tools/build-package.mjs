#!/usr/bin/env node
// Shared build for @pongpakbn React packages (ui, icons, themes). Run from the package directory.
//
// Per-file ESM emit with tsc, not a bundler, so each module keeps its own 'use client' directive:
// server-safe modules (Card, Badge, icons) stay usable in React Server Components. The build fails
// if a directive goes missing. Copies src/*.css into dist/.
//
// Builds in place: dist/ is never deleted. A dev server watching the package (the Workspace's
// `next dev`, Storybook) used to see dist/styles.css vanish for the seconds tsc takes; Turbopack
// cached that "no valid target file" result on disk, so the error outlived the rebuild and even a
// restart until apps/workspace/.next/dev was removed. Now every file stays readable throughout:
// tsc overwrites its outputs, the CSS is rewritten (not copied, which keeps the old mtime on
// Windows and hides the change from watchers), and only files this build did not produce are
// removed afterwards.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const cwd = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
const require = createRequire(path.join(cwd, 'package.json'));
const dist = path.join(cwd, 'dist');

const filesIn = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile()) : []);
const before = filesIn(dist);

// --listEmittedFiles prints "TSFILE: <path>" for each output; everything else (diagnostics) is
// passed through. The config has no incremental mode, so tsc emits every output on every build.
let out;
try {
  out = execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json', '--listEmittedFiles'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
} catch (error) {
  process.stdout.write(String(error.stdout ?? '').split('\n').filter((l) => !l.startsWith('TSFILE: ')).join('\n'));
  process.exit(typeof error.status === 'number' ? error.status : 1);
}
const lines = out.split(/\r?\n/);
process.stdout.write(lines.filter((l) => l && !l.startsWith('TSFILE: ')).map((l) => `${l}\n`).join(''));
const produced = new Set(lines.filter((l) => l.startsWith('TSFILE: ')).map((l) => path.relative(dist, path.resolve(l.slice(8).trim()))));

for (const f of fs.readdirSync('src')) {
  if (!f.endsWith('.css')) continue;
  fs.writeFileSync(path.join(dist, f), fs.readFileSync(path.join('src', f)));
  produced.add(f);
}

// Outputs of modules that no longer exist (a renamed or deleted source file).
for (const f of before) if (!produced.has(f)) fs.rmSync(path.join(dist, f), { force: true });
for (const d of fs.readdirSync(dist, { recursive: true }).map(String).sort((a, b) => b.length - a.length)) {
  const p = path.join(dist, d);
  if (fs.statSync(p).isDirectory() && fs.readdirSync(p).length === 0) fs.rmdirSync(p);
}

const files = fs.readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
const missing = files.filter((f) => {
  const base = path.join('src', f.replace(/\.js$/, ''));
  const src = fs.existsSync(`${base}.tsx`) ? `${base}.tsx` : fs.existsSync(`${base}.ts`) ? `${base}.ts` : null;
  if (!src) return false;
  const wants = /^['"]use client['"]/.test(fs.readFileSync(src, 'utf8'));
  return wants && !/^['"]use client['"]/.test(fs.readFileSync(path.join('dist', f), 'utf8'));
});
if (missing.length) { console.error(`✖ ${pkg.name}: lost "use client" in`, missing); process.exit(1); }
console.log(`${pkg.name}: built ${files.length} modules → dist/`);
