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
  const scan = (baseDir) => {
    if (!fs.existsSync(baseDir)) return;
    for (const dir of fs.readdirSync(baseDir, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      const file = path.join(baseDir, dir.name, 'package.json');
      if (!fs.existsSync(file)) continue;
      const pkg = readJson(file);
      if (pkg.name?.startsWith('@pongpakbn/') && !pkg.private) out[pkg.name] = pkg.version;
    }
  };
  scan(path.join(ROOT, 'packages'));
  scan(path.join(ROOT, 'packages/brands'));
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
  if (manifest.healthUrl) {
    if (!manifest.healthUrl.startsWith('https://') && !(dev && isLocal(manifest.healthUrl))) problems.push('healthUrl must use https');
    else if (originOf(manifest.healthUrl) !== origin) problems.push(`healthUrl must share the origin of manifestUrl (${origin})`);
  }
  if (!facts.icons.includes(manifest.icon)) problems.push(`icon "${manifest.icon}" is not in @pongpakbn/icons`);
  const brand = manifest.brand ?? 'default';
  if (!facts.brands.includes(brand)) problems.push(`brand "${brand}" is not in packages/brands`);
  const ids = new Set();
  for (const page of manifest.pages ?? []) {
    if (ids.has(page.id)) problems.push(`duplicate page id "${page.id}"`);
    ids.add(page.id);
  }
  if (manifest.project) problems.push(...checkProject(manifest.project));
  return problems;
}

// ---------------------------------------------------------------------------------------------
// The project block is public: names and prose only. Reject anything that looks like a secret or a value.
// ---------------------------------------------------------------------------------------------
const SECRET_PATTERNS = [
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./, 'a JWT'],
  [/\bsk-[A-Za-z0-9_-]{16,}/, 'an sk- API key'],
  [/\bAIza[0-9A-Za-z_-]{20,}/, 'a Google API key'],
  [/\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{10,}/, 'a Supabase key'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/, 'a GitHub token'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/:\/\/[^\s/:@]+:[^\s/@]+@/, 'a URL with credentials'],
  [/\bpostgres(?:ql)?:\/\//i, 'a database connection string'],
  [/\b[0-9a-f]{32,}\b/i, 'a long hex string'],
  [/\b[a-z0-9]{20}\.supabase\.co\b/, 'a Supabase project host'],
];

/** @returns {string[]} what the text looks like, empty when it looks fine. */
export function looksSecret(text) {
  return SECRET_PATTERNS.filter(([re]) => re.test(text)).map(([, what]) => what);
}

/** A doc path is a plain relative path inside the repository: no scheme, no leading slash, no "." or "..", no backslash. */
export const isRepoPath = (p) =>
  !/^[a-z][a-z0-9+.-]*:/i.test(p) &&
  !p.startsWith('/') &&
  !p.includes('\\') &&
  !p.split('/').some((seg) => seg === '.' || seg === '..') &&
  /^[\w .()@+-]+(\/[\w .()@+-]+)*$/u.test(p);

function projectStrings(project) {
  const out = [];
  const visit = (value, where) => {
    if (typeof value === 'string') out.push([where, value]);
    else if (Array.isArray(value)) value.forEach((v, i) => visit(v, `${where}[${i}]`));
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) visit(v, `${where}.${k}`);
  };
  visit(project, 'project');
  return out;
}

export function checkProject(project) {
  const problems = [];
  for (const [where, text] of projectStrings(project)) {
    const found = looksSecret(text);
    if (found.length) problems.push(`${where} looks like ${found.join(' and ')}: the project block is public, never put values or secrets in it`);
  }
  (project.docs ?? []).forEach((doc, i) => { if (!isRepoPath(doc.path)) problems.push(`project.docs[${i}].path must be a relative path inside the repository`); });
  (project.environments ?? []).forEach((env, i) => { if (env.url && !env.url.startsWith('https://')) problems.push(`project.environments[${i}].url must use https`); });
  const names = new Set();
  (project.envVars ?? []).forEach((v) => { if (names.has(v.name)) problems.push(`duplicate env var name "${v.name}"`); names.add(v.name); });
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
 * A project with no @pongpakbn/* package at all is 'none' (not adopted yet), see projectDrift.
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
  const states = Object.values(packages).map((p) => p.state);
  // No package installed: the project joined before adopting the design system. Not a drift, so not 'current'.
  return { packages, overall: states.length ? overallDrift(states) : 'none' };
}

// ---------------------------------------------------------------------------------------------
// What the Projects page reads
// ---------------------------------------------------------------------------------------------
/** Active and deprecated projects are shown; proposed is validated but hidden; retired is gone. */
export const isShown = (status) => status === 'active' || status === 'deprecated';

/** Docs become links to the repository's default branch; without an https repo they have no URL. */
export function withDocUrls(project, repo) {
  if (!project.docs) return project;
  const base = typeof repo === 'string' && repo.startsWith('https://') ? repo.replace(/\/$/, '') : null;
  return { ...project, docs: project.docs.map((d) => ({ ...d, url: base ? `${base}/blob/HEAD/${d.path.split('/').map(encodeURIComponent).join('/')}` : null })) };
}

/**
 * A snapshot or the Projects file without the fields every sync rewrites (when it ran, how long the answer took). Two
 * files that are equal after this differ only in timing, so the nightly job has nothing worth committing.
 */
export function withoutTiming(value) {
  const check = (c) => {
    if (!c) return c;
    const { at, ms, ...rest } = c;
    return rest;
  };
  const record = ({ lastAttemptAt, lastSuccessAt, lastCheck, health, ...rest }) => ({
    ...rest,
    ...(lastCheck !== undefined ? { lastCheck: check(lastCheck) } : {}),
    ...(health !== undefined ? { health: check(health) } : {}),
  });
  return Array.isArray(value?.projects) ? { ...value, projects: value.projects.map(record) } : record(value);
}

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
        accent: m.accent ?? null,
        brand: m.brand ?? 'default',
        links: { ...m.links, ...(typeof registration.repo === 'string' && registration.repo.startsWith('https://') ? { repo: registration.repo } : {}) },
        pages: m.pages ?? [],
        project: m.project ? withDocUrls(m.project, registration.repo) : null,
        designSystem: projectDrift(m.designSystem, current),
        auth: m.auth ?? null,
        compliance: m.compliance ?? null,
        healthUrl: m.healthUrl ?? null,
        builtAt: m.builtAt,
        commit: m.commit ?? null,
        lastSuccessAt: snapshot.lastSuccessAt,
        lastError: snapshot.lastError ?? null,
        health: snapshot.lastCheck ?? null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return { current, projects };
}

/** The sign-in policy file: when an existing project's missing `auth` block turns from a warning into an error. */
export function readAuthPolicy() {
  const file = path.join(REGISTRY, 'auth-policy.json');
  const value = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const requiredFrom = value.requiredFrom ?? null;
  if (requiredFrom !== null && (typeof requiredFrom !== 'string' || !isDate(requiredFrom))) {
    throw new Error(`registry/auth-policy.json: requiredFrom must be a valid YYYY-MM-DD date or null, got ${JSON.stringify(requiredFrom)}`);
  }
  return { requiredFrom };
}

/** The design-system adoption policy file: required packages, house brand, and enforcement cut-off date. */
export function readDesignPolicy() {
  const file = path.join(REGISTRY, 'design-policy.json');
  const value = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const requiredFrom = value.requiredFrom ?? null;
  if (requiredFrom !== null && (typeof requiredFrom !== 'string' || !isDate(requiredFrom))) {
    throw new Error(`registry/design-policy.json: requiredFrom must be a valid YYYY-MM-DD date or null, got ${JSON.stringify(requiredFrom)}`);
  }
  return {
    requiredPackages: Array.isArray(value.requiredPackages) ? value.requiredPackages : ['@pongpakbn/tokens', '@pongpakbn/ui'],
    requiredDevPackages: Array.isArray(value.requiredDevPackages) ? value.requiredDevPackages : ['@pongpakbn/eslint-plugin', '@pongpakbn/stylelint-config'],
    defaultBrand: typeof value.defaultBrand === 'string' ? value.defaultBrand : 'default',
    requiredFrom,
  };
}

/**
 * Mirrors authProblem(): every new Workspace project must adopt the design system (required runtime + lint packages)
 * and use the house brand (`mono`) unless registration.brandException is documented. Existing active projects warn
 * until design-policy.json's requiredFrom cut-off, then fail registry:check.
 */
export function designProblem(manifest, registration, { isNew = false, policy = readDesignPolicy(), today = new Date().toISOString().slice(0, 10) } = {}) {
  if (!isNew && registration.status !== 'active') return null;
  const ds = manifest?.designSystem ?? {};
  const compliance = manifest?.compliance ?? {};
  const issues = [];

  const missingRuntime = (policy.requiredPackages ?? []).filter((pkg) => !ds[pkg]);
  if (missingRuntime.length) issues.push(`missing required design packages: ${missingRuntime.join(', ')}`);

  const hasDevPkg = (pkg) => {
    if (ds[pkg]) return true;
    if (pkg === '@pongpakbn/eslint-plugin' && compliance.eslintPlugin === true) return true;
    if (pkg === '@pongpakbn/stylelint-config' && compliance.stylelintConfig === true) return true;
    return false;
  };
  const missingDev = (policy.requiredDevPackages ?? []).filter((pkg) => !hasDevPkg(pkg));
  if (missingDev.length) issues.push(`missing required lint packages: ${missingDev.join(', ')}`);

  const brand = manifest?.brand ?? 'default';
  if (policy.defaultBrand && brand !== policy.defaultBrand && !registration.brandException) {
    issues.push(`brand "${brand}" is not the house brand "${policy.defaultBrand}" (add brandException to registration if intentional)`);
  }

  if (issues.length === 0) return null;
  const message = `design policy: ${issues.join('; ')} (docs/architecture/08-governance.md, 8.14)`;
  if (isNew) return { level: 'error', message: `${message}; a new registration must adopt the design system before it can be added` };
  if (policy.requiredFrom !== null && today >= policy.requiredFrom) return { level: 'error', message: `${message}; required since ${policy.requiredFrom}` };
  return { level: 'warning', message: policy.requiredFrom ? `${message}; required from ${policy.requiredFrom}` : message };
}

/**
 * Every project in the Workspace signs in through the Workspace (13.11 step 6). Returns null when the registration is
 * fine, otherwise `{ level, message }`: an `error` for a registration this branch adds, or for any active one once the
 * cut-off date has passed; a `warning` for an existing active one before that. Proposed, deprecated and retired
 * registrations are not held to it (they are not live, or are on their way out).
 */
export function authProblem(registration, { isNew = false, requiredFrom = null, today = new Date().toISOString().slice(0, 10) } = {}) {
  if (registration.auth) return null;
  if (!isNew && registration.status !== 'active') return null;
  const message = 'no auth block: every Workspace project signs in through the Workspace (docs/architecture/13-auth-sso.md, 13.11)';
  if (isNew) return { level: 'error', message: `${message}; a new registration needs it before it can be added` };
  if (requiredFrom !== null && today >= requiredFrom) return { level: 'error', message: `${message}; required since ${requiredFrom}` };
  return { level: 'warning', message: requiredFrom ? `${message}; required from ${requiredFrom}` : message };
}
