// Per-file ESM build with tsc: keeps each module's "use client" directive intact (bundlers strip
// directives when concatenating), so server components can import Card/Badge without a client boundary.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
fs.rmSync('dist', { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'], { stdio: 'inherit' });
fs.copyFileSync('src/styles.css', 'dist/styles.css');

// Guard: every client module must still start with the directive after emit.
const missing = [];
for (const f of fs.readdirSync('dist', { recursive: true })) {
  if (!String(f).endsWith('.js')) continue;
  const src = `src/${String(f).replace(/\.js$/, '.tsx')}`;
  if (!fs.existsSync(src)) continue;
  const wants = fs.readFileSync(src, 'utf8').startsWith("'use client'");
  const has = fs.readFileSync(`dist/${f}`, 'utf8').startsWith("'use client'") || fs.readFileSync(`dist/${f}`, 'utf8').startsWith('"use client"');
  if (wants && !has) missing.push(f);
}
if (missing.length) { console.error('lost "use client" in:', missing); process.exit(1); }
console.log(`@pongpakbn/ui: built ${fs.readdirSync('dist', { recursive: true }).filter((f) => String(f).endsWith('.js')).length} modules → dist/`);
