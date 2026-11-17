#!/usr/bin/env node
// Shared build for @pongpakbn React packages (ui, icons, themes). Run from the package directory.
//
// Per-file ESM emit with tsc, not a bundler, so each module keeps its own 'use client' directive:
// server-safe modules (Card, Badge, icons) stay usable in React Server Components. The build fails
// if a directive goes missing. Copies src/*.css into dist/.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const cwd = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
const require = createRequire(path.join(cwd, 'package.json'));

fs.rmSync('dist', { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'], { stdio: 'inherit' });

for (const f of fs.readdirSync('src')) if (f.endsWith('.css')) fs.copyFileSync(path.join('src', f), path.join('dist', f));

const files = fs.readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
const missing = files.filter((f) => {
  const src = path.join('src', f.replace(/\.js$/, '.tsx'));
  if (!fs.existsSync(src)) return false;
  const wants = /^['"]use client['"]/.test(fs.readFileSync(src, 'utf8'));
  return wants && !/^['"]use client['"]/.test(fs.readFileSync(path.join('dist', f), 'utf8'));
});
if (missing.length) { console.error(`✖ ${pkg.name}: lost "use client" in`, missing); process.exit(1); }
console.log(`${pkg.name}: built ${files.length} modules → dist/`);
