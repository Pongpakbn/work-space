#!/usr/bin/env node
// Workspace registry sync (docs/architecture/11-workspace-registry.md).
//
//   node tools/registry/sync.mjs                 fetch every manifest, validate, update snapshots, regenerate
//   node tools/registry/sync.mjs --offline       no network: regenerate the Projects data from the snapshots
//   node tools/registry/sync.mjs --check         PR gate: fetch and validate, write nothing, exit 1 on a problem
//   options: --dev (allow http://localhost links)  --base <git ref> (default origin/main, for --check)
//
// A failing project never fails a sync: the previous snapshot stays and the error is recorded on it (and
// printed as a warning). Only --check fails, and only for a registration that is active or deprecated, or new
// or changed in this branch. An invalid registration file always fails.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, REGISTRY, createValidators, iconNames, brandNames, currentVersions, checkManifest, buildProjectsFile, projectMdx } from './lib.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => (flag(name) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const offline = flag('offline');
const check = flag('check');
const dev = flag('dev');
const base = opt('base', 'origin/main');

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 64 * 1024;
const PROJECTS_DIR = path.join(REGISTRY, 'projects');
const SNAPSHOT_DIR = path.join(REGISTRY, 'snapshot');
const GENERATED = path.join(ROOT, 'apps/storybook/src/workspace/projects.generated.json');
const PAGES_DIR = path.join(ROOT, 'apps/storybook/src/workspace/projects');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

/** GET a URL with a timeout and a size cap; returns the parsed JSON. */
async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' }, redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) throw new Error(`redirected (${res.status}); the manifest must be served at the registered URL`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error(`response is ${buf.length} bytes (limit ${MAX_BYTES})`);
    return JSON.parse(buf.toString('utf8'));
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? `timed out after ${TIMEOUT_MS / 1000}s` : e.message);
  } finally {
    clearTimeout(timer);
  }
}

/** Registrations that changed (or are new) against the base branch; if git cannot tell, assume all did. */
function changedRegistrations() {
  try {
    const out = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`, '--', 'registry/projects'], { cwd: ROOT, encoding: 'utf8' });
    return new Set(out.split('\n').filter(Boolean).map((f) => path.basename(f, '.json')));
  } catch {
    return null;
  }
}

const validators = createValidators();
const facts = { icons: iconNames(), brands: brandNames() };
const current = currentVersions();
const now = new Date().toISOString();

const files = fs.readdirSync(PROJECTS_DIR).filter((f) => f.endsWith('.json')).sort();
const problems = [];
const fatal = [];
const warnings = [];
const entries = [];
const changed = check ? changedRegistrations() : null;

for (const file of files) {
  const id = path.basename(file, '.json');
  const registration = readJson(path.join(PROJECTS_DIR, file));
  const snapshotFile = path.join(SNAPSHOT_DIR, `${id}.json`);
  let snapshot = fs.existsSync(snapshotFile) ? readJson(snapshotFile) : null;

  const regProblems = validators.registration(registration);
  if (registration.id !== id) regProblems.push(`id "${registration.id}" must equal the file name "${id}"`);
  if (regProblems.length) {
    fatal.push(`${id}: invalid registration: ${regProblems.join('; ')}`);
    continue;
  }
  if (registration.status === 'retired') continue;

  // A project is held to the strict gate when it is live, or when this branch adds or changes it.
  const strict = registration.status !== 'proposed' || changed === null || changed.has(id);
  const report = (message) => (check && strict ? problems : warnings).push(`${id}: ${message}`);

  if (!offline) {
    let error = null;
    try {
      const manifest = await fetchJson(registration.manifestUrl);
      const schemaProblems = validators.manifest(manifest);
      const found = schemaProblems.length ? schemaProblems : checkManifest(manifest, registration, facts, { dev });
      if (found.length) throw new Error(found.join('; '));
      const storybook = manifest.links?.storybook;
      if (storybook) await fetchJson(new URL('index.json', storybook.endsWith('/') ? storybook : `${storybook}/`).href).catch((e) => { throw new Error(`links.storybook: index.json not reachable (${e.message})`); });
      snapshot = { manifest, lastSuccessAt: now, lastAttemptAt: now, lastError: null };
    } catch (e) {
      error = e.message;
      report(`manifest rejected: ${error}`);
      if (snapshot) snapshot = { ...snapshot, lastAttemptAt: now, lastError: error };
      else warnings.push(`${id}: no valid snapshot yet, skipped`);
    }
    if (!check && snapshot) writeJson(snapshotFile, snapshot);
  }
  entries.push({ registration, snapshot });
}

if (!check) {
  const projectsFile = buildProjectsFile(entries, current);
  writeJson(GENERATED, projectsFile);

  // One generated Storybook page per shown project; pages of projects that are no longer shown are removed.
  fs.mkdirSync(PAGES_DIR, { recursive: true });
  const keep = new Set();
  for (const project of projectsFile.projects) {
    const file = `${project.id}.mdx`;
    keep.add(file);
    fs.writeFileSync(path.join(PAGES_DIR, file), projectMdx(project));
  }
  for (const file of fs.readdirSync(PAGES_DIR)) {
    if (file.endsWith('.mdx') && !keep.has(file)) fs.unlinkSync(path.join(PAGES_DIR, file));
  }
}

for (const w of warnings) console.warn(`warning  ${w}`);
for (const p of [...fatal, ...problems]) console.error(`error    ${p}`);
const shown = entries.filter(({ registration, snapshot }) => snapshot?.manifest && registration.status !== 'proposed').length;
console.log(`registry: ${files.length} registration(s), ${shown} shown${offline ? ' (offline)' : ''}${check ? ' (check)' : ''}`);
if (fatal.length || (check && problems.length)) process.exit(1);
