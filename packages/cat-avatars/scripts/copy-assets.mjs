#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const to = args.indexOf('--to');
if (args.includes('--help') || to < 0 || !args[to + 1] || args[to + 1].startsWith('--')) {
  console.log('Usage: cat-avatars-copy --to public/cat-avatars [--force]\nCopies the eight packaged WebP files; existing different files need --force.');
  process.exit(args.includes('--help') ? 0 : 1);
}
if (args.some((arg, i) => i !== to && i !== to + 1 && arg !== '--force')) {
  console.error('Unknown option. Use --help.'); process.exit(1);
}
const source = fileURLToPath(new URL('../assets/', import.meta.url));
const destination = path.resolve(args[to + 1]);
const force = args.includes('--force');
const files = (await fs.readdir(source)).filter((file) => /^cat-[a-z]+\.webp$/.test(file)).sort();
if (files.length !== 8) throw new Error('Expected the complete eight-cat asset set.');
const pending = [];
// Preflight every conflict before copying anything.
for (const file of files) {
  const bytes = await fs.readFile(path.join(source, file));
  let existing;
  try { existing = await fs.readFile(path.join(destination, file)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (existing?.equals(bytes)) continue;
  if (existing && !force) throw new Error(`Refusing to overwrite ${file}. Choose another directory or use --force.`);
  pending.push({ file, bytes });
}
await fs.mkdir(destination, { recursive: true });
for (const { file, bytes } of pending) await fs.writeFile(path.join(destination, file), bytes, { flag: force ? 'w' : 'wx' });
console.log(`Cat avatars: ${pending.length} copied, ${files.length - pending.length} already current. ${destination}`);
