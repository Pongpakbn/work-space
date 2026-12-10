#!/usr/bin/env node
// Workspace registry sync (docs/architecture/11-workspace-registry.md).
//
//   node tools/registry/sync.mjs                 fetch every manifest, validate, update snapshots, regenerate
//   node tools/registry/sync.mjs --offline       no network: regenerate the Projects data from the snapshots
//   node tools/registry/sync.mjs --check         PR gate: fetch and validate, write nothing, exit 1 on a problem
//   options: --dev (allow http://localhost links)  --base <git ref> (default origin/main, for --check)
//            --only-changed (with --check: only validate registrations added/modified vs --base)
//
// A failing project never fails a sync: the previous snapshot stays and the error is recorded on it (and
// printed as a warning). Only --check fails, and only for a registration that is active or deprecated, or new
// or changed in this branch. An invalid registration file always fails. Sign-in (13.11 step 6): a registration this
// branch adds must have an auth block; an existing active one gets a warning until registry/auth-policy.json's cut-off.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, REGISTRY, createValidators, iconNames, brandNames, currentVersions, checkManifest, buildProjectsFile, readAuthPolicy, authProblem, readDesignPolicy, designProblem } from './lib.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => (flag(name) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const offline = flag('offline');
const check = flag('check');
const dev = flag('dev');
const onlyChanged = flag('only-changed');
const base = opt('base', 'origin/main');

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 64 * 1024;
const MAX_STORYBOOK_BYTES = 2 * 1024 * 1024;
const PROJECTS_DIR = path.join(REGISTRY, 'projects');
const SNAPSHOT_DIR = path.join(REGISTRY, 'snapshot');
const GENERATED = path.join(ROOT, 'apps/workspace/data/projects.generated.json');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

/**
 * GET a URL with a timeout and a size cap; returns the parsed JSON. When a `probe` is given it records what the request
 * showed about the site: the HTTP status and how long the answer took. Any answer below 500 counts as reachable (the site
 * is up even if the manifest is missing); a timeout, a network error or a 5xx does not.
 */
async function readBounded(res, maxBytes) {
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error(`response is ${declared} bytes (limit ${maxBytes})`);
  }
  if (!res.body) {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) throw new Error(`response is ${buf.length} bytes (limit ${maxBytes})`);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(`response exceeds limit (${maxBytes} bytes)`);
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

async function fetchJson(url, probe, { maxBytes = MAX_BYTES } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = performance.now();
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' }, redirect: 'manual' });
    if (probe) { probe.status = res.status; probe.ms = Math.round(performance.now() - started); probe.reachable = res.status < 500; }
    if (res.status >= 300 && res.status < 400) throw new Error(`redirected (${res.status}); the manifest must be served at the registered URL`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await readBounded(res, maxBytes);
    return JSON.parse(buf.toString('utf8'));
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? `timed out after ${TIMEOUT_MS / 1000}s` : e.message);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Registrations that changed (or are new) against the base branch; if git cannot tell, assume all did. With
 * `addedOnly`, only the files this branch adds; if git cannot tell, null (callers then treat none as new).
 */
function changedRegistrations({ addedOnly = false } = {}) {
  try {
    const out = execFileSync('git', ['diff', '--name-only', ...(addedOnly ? ['--diff-filter=A'] : []), `${base}...HEAD`, '--', 'registry/projects'], { cwd: ROOT, encoding: 'utf8' });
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
const added = check ? changedRegistrations({ addedOnly: true }) : null;
const authPolicy = readAuthPolicy();
const designPolicy = readDesignPolicy();

for (const file of files) {
  const id = path.basename(file, '.json');
  if (check && onlyChanged && changed !== null && !changed.has(id)) continue;
  const registration = readJson(path.join(PROJECTS_DIR, file));
  const snapshotFile = path.join(SNAPSHOT_DIR, `${id}.json`);
  let snapshot = fs.existsSync(snapshotFile) ? readJson(snapshotFile) : null;

  const regProblems = validators.registration(registration);
  if (registration.id !== id) regProblems.push(`id "${registration.id}" must equal the file name "${id}"`);
  if (!dev && typeof registration.manifestUrl === 'string' && !registration.manifestUrl.startsWith('https://')) {
    regProblems.push('manifestUrl must use https (use --dev for http://localhost)');
  }
  if (regProblems.length) {
    fatal.push(`${id}: invalid registration: ${regProblems.join('; ')}`);
    continue;
  }
  if (registration.status === 'retired') continue;

  // A project is held to the strict gate when it is live, or when this branch adds or changes it.
  const strict = registration.status !== 'proposed' || changed === null || changed.has(id);
  const report = (message) => (check && strict ? problems : warnings).push(`${id}: ${message}`);
  const isNew = added?.has(id) ?? false;

  // Sign-in through the Workspace: an error fails --check (and only --check); a warning is printed in every mode.
  const auth = authProblem(registration, { isNew, requiredFrom: authPolicy.requiredFrom });
  if (auth) (auth.level === 'error' && check ? problems : warnings).push(`${id}: ${auth.message}`);

  if (!offline) {
    let error = null;
    const probe = { reachable: false, status: null, ms: null };
    try {
      const manifest = await fetchJson(registration.manifestUrl, probe);
      const schemaProblems = validators.manifest(manifest);
      const found = schemaProblems.length ? schemaProblems : checkManifest(manifest, registration, facts, { dev });
      if (found.length) throw new Error(found.join('; '));
      const storybook = manifest.links?.storybook;
      if (storybook) {
        await fetchJson(new URL('index.json', storybook.endsWith('/') ? storybook : `${storybook}/`).href, null, { maxBytes: MAX_STORYBOOK_BYTES })
          .catch((e) => { throw new Error(`links.storybook: index.json not reachable (${e.message})`); });
      }
      const design = designProblem(manifest, registration, { isNew, policy: designPolicy });
      if (design) (design.level === 'error' && check ? problems : warnings).push(`${id}: ${design.message}`);
      snapshot = { manifest, lastSuccessAt: now, lastAttemptAt: now, lastError: null, lastCheck: { at: now, ...probe } };
    } catch (e) {
      error = e.message;
      report(`manifest rejected: ${error}`);
      if (snapshot) snapshot = { ...snapshot, lastAttemptAt: now, lastError: error, lastCheck: { at: now, ...probe } };
      else warnings.push(`${id}: no valid snapshot yet, skipped`);
    }
    if (!check && snapshot) writeJson(snapshotFile, snapshot);
  }
  entries.push({ registration, snapshot });
}

if (!check) {
  writeJson(GENERATED, buildProjectsFile(entries, current));
}

for (const w of warnings) console.warn(`warning  ${w}`);
for (const p of [...fatal, ...problems]) console.error(`error    ${p}`);
const shown = entries.filter(({ registration, snapshot }) => snapshot?.manifest && registration.status !== 'proposed').length;
console.log(`registry: ${files.length} registration(s), ${shown} shown${offline ? ' (offline)' : ''}${check ? ' (check)' : ''}`);
if (fatal.length || (check && problems.length)) process.exit(1);
