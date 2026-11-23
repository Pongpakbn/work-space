// Pure helpers for the workspace registry (docs/architecture/11-workspace-registry.md). No network and no
// writes: sync.mjs does the IO and calls these, and registry.test.mjs tests them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
export const REGISTRY = path.join(ROOT, 'registry');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

// ---------------------------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------------------------
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const isDateTime = (s) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(s) && !Number.isNaN(Date.parse(s));
const isUri = (s) => { try { return Boolean(new URL(s).protocol); } catch { return false; } };

export function createValidators() {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addFormat('uri', isUri);
  ajv.addFormat('date', (s) => { try { return isDate(s); } catch { return false; } });
  ajv.addFormat('date-time', isDateTime);
  const compile = (name) => ajv.compile(readJson(path.join(REGISTRY, 'schema', name)));
  const registration = compile('registration.schema.json');
  const manifest = compile('manifest.schema.json');
  const run = (validate) => (value) => (validate(value) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`));
  return { registration: run(registration), manifest: run(manifest) };
}

// ---------------------------------------------------------------------------------------------
// Facts about this monorepo (what a manifest is checked against)
// ---------------------------------------------------------------------------------------------
export function iconNames() {
  const src = fs.readFileSync(path.join(ROOT, 'packages/icons/src/icons.generated.tsx'), 'utf8');
  const block = /export const iconNames = \[([\s\S]*?)\] as const/.exec(src);
  if (!block) throw new Error('Could not read iconNames from packages/icons/src/icons.generated.tsx');
  return [...block[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
}

export const brandNames = () =>
  fs.readdirSync(path.join(ROOT, 'packages/brands'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

/** Versions of the published @pongpakbn/* packages in this monorepo: the "current" a project is compared with. */
export function currentVersions() {
  const out = {};
  for (const dir of fs.readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })) {
    const file = path.join(ROOT, 'packages', dir.name, 'package.json');
    if (!dir.isDirectory() || !fs.existsSync(file)) continue;
    const pkg = readJson(file);
    if (pkg.name?.startsWith('@pongpakbn/') && !pkg.private) out[pkg.name] = pkg.version;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

// ---------------------------------------------------------------------------------------------
// Validation beyond the JSON Schema (section 11.6)
// ---------------------------------------------------------------------------------------------
const originOf = (url) => { try { return new URL(url).origin; } catch { return null; } };
const isLocal = (url) => { try { const u = new URL(url); return u.protocol === 'http:' && u.hostname === 'localhost'; } catch { return false; } };

/**
 * @returns {string[]} problems; empty means the manifest is accepted.
 * `facts` = { icons: string[], brands: string[] }. `dev` also allows http://localhost links.
 */
export function checkManifest(manifest, registration, facts, { dev = false } = {}) {
  const problems = [];
  if (manifest.id !== registration.id) problems.push(`manifest id "${manifest.id}" does not match the registration id "${registration.id}"`);
  const origin = originOf(registration.manifestUrl);
  for (const [key, url] of Object.entries(manifest.links ?? {})) {
    if (!url.startsWith('https://') && !(dev && isLocal(url))) problems.push(`links.${key} must use https`);
    else if (originOf(url) !== origin) problems.push(`links.${key} must share the origin of manifestUrl (${origin})`);
  }
  if (!facts.icons.includes(manifest.icon)) problems.push(`icon "${manifest.icon}" is not in @pongpakbn/icons`);
  const brand = manifest.brand ?? 'default';
  if (!facts.brands.includes(brand)) problems.push(`brand "${brand}" is not in packages/brands`);
  const ids = new Set();
  for (const page of manifest.pages ?? []) {
    if (ids.has(page.id)) problems.push(`duplicate page id "${page.id}"`);
    ids.add(page.id);
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// Design-system drift
// ---------------------------------------------------------------------------------------------
const parse = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v ?? ''); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * current: same version. behind: same major, lower minor or patch. outdated: lower major.
 * unknown: ahead of this repo, unparsable, or a package this repo does not publish.
 */
export function driftState(installed, current) {
  const a = parse(installed), b = parse(current);
  if (!a || !b) return 'unknown';
  const c = compare(a, b);
  if (c > 0) return 'unknown';
  if (c === 0) return 'current';
  return a[0] < b[0] ? 'outdated' : 'behind';
}

const rank = { current: 0, unknown: 1, behind: 2, outdated: 3 };
/** Worst state of a project, for its single badge. */
export const overallDrift = (states) => states.reduce((worst, s) => (rank[s] > rank[worst] ? s : worst), 'current');

export function projectDrift(designSystem, current) {
  const packages = Object.fromEntries(
    Object.entries(designSystem).map(([name, installed]) => [name, { installed, current: current[name] ?? null, state: driftState(installed, current[name]) }]),
  );
  return { packages, overall: overallDrift(Object.values(packages).map((p) => p.state)) };
}

// ---------------------------------------------------------------------------------------------
// What the Projects page reads
// ---------------------------------------------------------------------------------------------
/** Active and deprecated projects are shown; proposed is validated but hidden; retired is gone. */
export const isShown = (status) => status === 'active' || status === 'deprecated';

export function buildProjectsFile(entries, current) {
  const projects = entries
    .filter(({ registration, snapshot }) => isShown(registration.status) && snapshot?.manifest)
    .map(({ registration, snapshot }) => {
      const m = snapshot.manifest;
      return {
        id: registration.id,
        status: registration.status,
        name: m.name,
        description: m.description ?? '',
        icon: m.icon,
        brand: m.brand ?? 'default',
        links: { ...m.links, ...(registration.repo ? { repo: registration.repo } : {}) },
        pages: m.pages ?? [],
        designSystem: projectDrift(m.designSystem, current),
        builtAt: m.builtAt,
        commit: m.commit ?? null,
        lastSuccessAt: snapshot.lastSuccessAt,
        lastError: snapshot.lastError ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return { current, projects };
}
