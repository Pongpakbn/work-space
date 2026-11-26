#!/usr/bin/env node
// Traces the hand-drawn source images in art/<n>-<name>.png into svg/<name>.svg: the ink becomes one fill
// path, the white paper is dropped. Run after adding or changing an image, then `npm run generate`.
// See docs/architecture/12-illustrations.md 12.3.
//
// Usage: node scripts/trace.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const potrace = require('potrace');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// threshold: ink is anything darker than this (0 to 255); turdSize drops specks smaller than this many pixels.
const TRACE = { color: '#000', background: 'transparent', threshold: 140, turdSize: 6, optTolerance: 0.3, alphaMax: 1 };
const trace = (file) => new Promise((resolve, reject) => potrace.trace(file, TRACE, (err, svg) => (err ? reject(err) : resolve(svg))));

const files = fs.readdirSync(path.join(root, 'art')).filter((f) => /^\d+-[a-z]+(-[a-z]+)*\.png$/.test(f));
fs.mkdirSync(path.join(root, 'svg'), { recursive: true });
for (const file of files) {
  const name = file.replace(/^\d+-|\.png$/g, '');
  const raw = await trace(path.join(root, 'art', file));
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(raw);
  const d = [...raw.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]).join(' ');
  fs.writeFileSync(path.join(root, 'svg', `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${d}"/></svg>\n`);
  console.log(`traced ${name}`);
}
