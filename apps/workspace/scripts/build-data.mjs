// Builds data/tokens.generated.json for the Tokens page from what the token package already produces:
//   - packages/tokens/dist/json/<brand>.<mode>.json   every resolved token for a brand and mode (npm run tokens:build)
//   - tools/token-lint/out/contrast-matrix.md         the contrast results for every pair and theme (npm run tokens:lint)
// Nothing is typed by hand, so the page cannot disagree with the tokens. The file is git-ignored and rebuilt by predev and
// prebuild. Without the contrast report (tokens:lint not run) the page says so instead of showing a stale table.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const jsonDir = path.join(root, 'packages/tokens/dist/json');
const matrixFile = path.join(root, 'tools/token-lint/out/contrast-matrix.md');
const outFile = path.join(here, '../data/tokens.generated.json');

if (!existsSync(jsonDir)) {
  console.error('build-data: packages/tokens/dist/json is missing. Run npm run tokens:build first.');
  process.exit(1);
}

// Themes, in the order the token package lists them: brand.mode
const themes = readdirSync(jsonDir)
  .filter((f) => /^[a-z0-9-]+\.(light|dark)\.json$/.test(f))
  .map((f) => f.replace(/\.json$/, ''))
  .sort();
const brands = [...new Set(themes.map((t) => t.split('.')[0]))];

const byTheme = Object.fromEntries(themes.map((t) => [t, JSON.parse(readFileSync(path.join(jsonDir, `${t}.json`), 'utf8'))]));
const names = Object.keys(byTheme[themes[0]]).sort();

/** color | typography | shadow | dimension | duration | easing | number | text, from the value and the name. */
function kindOf(name, value) {
  if (typeof value === 'object') return 'typography';
  if (typeof value === 'string' && /^(#|rgb|hsl)/.test(value)) return 'color';
  if (name.startsWith('elevation.') || name.endsWith('.elevation')) return 'shadow';
  if (name.startsWith('motion.duration')) return 'duration';
  if (name.startsWith('motion.easing')) return 'easing';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string' && /^-?[0-9.]+(rem|px|em|%)$/.test(value)) return 'dimension';
  return 'text';
}

const tokens = names.map((name) => {
  const values = themes.map((t) => byTheme[t][name]);
  const same = values.every((v) => JSON.stringify(v) === JSON.stringify(values[0]));
  return { name, kind: kindOf(name, values[0]), ...(same ? { value: values[0] } : { by: Object.fromEntries(themes.map((t, i) => [t, values[i]])) }) };
});

// The contrast report: a markdown table the token linter writes.
let contrast = null;
if (existsSync(matrixFile)) {
  const lines = readFileSync(matrixFile, 'utf8').split('\n');
  const header = lines.find((l) => l.startsWith('| Foreground |'));
  const summary = lines.find((l) => /pairs .* checks/.test(l))?.trim() ?? '';
  if (header) {
    const cols = header.split('|').map((c) => c.trim()).filter(Boolean).slice(3);
    const pairs = lines
      .filter((l) => l.startsWith('| `'))
      .map((l) => l.split('|').map((c) => c.trim()).filter(Boolean))
      .filter((cells) => cells.length === 3 + cols.length)
      .map(([fg, bg, min, ...ratios]) => ({ fg: fg.replaceAll('`', ''), bg: bg.replaceAll('`', ''), min: Number(min), ratios: Object.fromEntries(cols.map((c, i) => [c.replace('/', '.'), Number(ratios[i])])) }));
    contrast = { summary, pairs };
  }
} else {
  console.warn('build-data: tools/token-lint/out/contrast-matrix.md is missing (run npm run tokens:lint); the Tokens page will not show contrast.');
}

mkdirSync(path.dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify({ brands, themes: themes.map((t) => ({ id: t, brand: t.split('.')[0], mode: t.split('.')[1] })), tokens, contrast })}\n`);
console.log(`build-data: ${tokens.length} tokens x ${themes.length} themes${contrast ? `, ${contrast.pairs.length} contrast pairs` : ', no contrast report'} -> data/tokens.generated.json`);

// The hub's SSO allow-list comes from registry/projects/<id>.json (hub-owned, PR-reviewed), never from a
// project's public manifest. A project without an auth block is simply not an OAuth client yet.
const registryDir = path.join(root, 'registry/projects');
const projectsFile = path.join(here, '../data/projects.generated.json');
const authFile = path.join(here, '../data/auth.generated.json');
const projects = existsSync(projectsFile) ? JSON.parse(readFileSync(projectsFile, 'utf8')).projects ?? [] : [];
const projectNames = new Map(projects.map((p) => [p.id, p.name]));

const clients = [];
if (existsSync(registryDir)) {
  for (const file of readdirSync(registryDir).filter((f) => f.endsWith('.json')).sort()) {
    const entry = JSON.parse(readFileSync(path.join(registryDir, file), 'utf8'));
    if (entry.status === 'retired' || entry.status === 'proposed') continue;
    if (!entry.auth?.clientId) continue;
    clients.push({
      projectId: entry.id,
      name: projectNames.get(entry.id) ?? entry.id,
      clientId: entry.auth.clientId,
      redirectUris: entry.auth.redirectUris ?? [],
      returnOrigins: entry.auth.returnOrigins ?? [],
    });
  }
}

writeFileSync(authFile, `${JSON.stringify({ clients }, null, 2)}\n`);
console.log(`build-data: ${clients.length} SSO client${clients.length === 1 ? '' : 's'} -> data/auth.generated.json`);
