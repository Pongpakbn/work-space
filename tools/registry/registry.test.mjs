// Run with: npm run registry:test (node's built-in test runner; no extra dependency).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createValidators, checkManifest, driftState, overallDrift, projectDrift, buildProjectsFile, iconNames, brandNames, currentVersions, looksSecret, isRepoPath } from './lib.mjs';

const validators = createValidators();
const facts = { icons: ['database', 'languages'], brands: ['default', 'mono'] };
const registration = { id: 'vaultessed', status: 'active', manifestUrl: 'https://vault.example.dev/wds-workspace.json', registeredAt: '2026-11-23' };
const manifest = (over = {}) => ({
  manifestVersion: 1,
  id: 'vaultessed',
  name: 'Vaultessed',
  icon: 'database',
  brand: 'mono',
  links: { app: 'https://vault.example.dev/' },
  designSystem: { '@pongpakbn/ui': '0.5.0' },
  pages: [{ id: 'overview', title: 'Overview', path: '/' }],
  builtAt: '2026-11-23T10:00:00Z',
  commit: 'a1b2c3d',
  ...over,
});

test('registrations: the shipped files are valid and their ids match the file names', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { REGISTRY } = await import('./lib.mjs');
  const dir = path.join(REGISTRY, 'projects');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length > 0);
  for (const f of files) {
    const value = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.deepEqual(validators.registration(value), [], f);
    assert.equal(value.id, path.basename(f, '.json'));
  }
});

test('registration schema: rejects a bad id, an http URL and an unknown field', () => {
  assert.notDeepEqual(validators.registration({ ...registration, id: 'Bad_Id' }), []);
  assert.notDeepEqual(validators.registration({ ...registration, manifestUrl: 'http://vault.example.dev/m.json' }), []);
  assert.notDeepEqual(validators.registration({ ...registration, extra: true }), []);
  assert.deepEqual(validators.registration(registration), []);
  assert.notDeepEqual(validators.registration({ ...registration, registeredAt: '2026-13-40' }), []);
});

test('manifest schema: accepts a valid manifest and rejects missing, malformed or unknown data', () => {
  assert.deepEqual(validators.manifest(manifest()), []);
  assert.notDeepEqual(validators.manifest(manifest({ manifestVersion: 2 })), []);
  // A project may join before adopting the design system: an empty map is valid, a non-@pongpakbn name is not.
  assert.deepEqual(validators.manifest(manifest({ designSystem: {} })), []);
  assert.notDeepEqual(validators.manifest(manifest({ designSystem: { react: '19.0.0' } })), []);
  assert.notDeepEqual(validators.manifest(manifest({ builtAt: 'yesterday' })), []);
  assert.notDeepEqual(validators.manifest(manifest({ icon: 'Not An Icon' })), []);
  assert.notDeepEqual(validators.manifest(manifest({ pages: [{ id: 'x', title: 'X', path: 'no-slash' }] })), []);
  const { links, ...withoutLinks } = manifest();
  assert.notDeepEqual(validators.manifest(withoutLinks), []);
});

test('checkManifest: accepts a good manifest', () => {
  assert.deepEqual(checkManifest(manifest(), registration, facts), []);
});

test('checkManifest: a project cannot impersonate another', () => {
  assert.match(checkManifest(manifest({ id: 'riphsa' }), registration, facts).join(), /does not match the registration id/);
});

test('checkManifest: links must be https and on the origin of the manifest URL', () => {
  assert.match(checkManifest(manifest({ links: { app: 'https://evil.example.dev/' } }), registration, facts).join(), /share the origin/);
  assert.match(checkManifest(manifest({ links: { app: 'http://vault.example.dev/' } }), registration, facts).join(), /must use https/);
  assert.deepEqual(checkManifest(manifest({ links: { app: 'http://localhost:3000/' } }), { ...registration, manifestUrl: 'http://localhost:3000/m.json' }, facts, { dev: true }), []);
  assert.match(checkManifest(manifest({ links: { app: 'http://localhost:3000/' } }), { ...registration, manifestUrl: 'http://localhost:3000/m.json' }, facts).join(), /must use https/);
});

test('checkManifest: icon and brand must exist, page ids must be unique', () => {
  assert.match(checkManifest(manifest({ icon: 'rocket' }), registration, facts).join(), /not in @pongpakbn\/icons/);
  assert.match(checkManifest(manifest({ brand: 'pink' }), registration, facts).join(), /not in packages\/brands/);
  assert.match(checkManifest(manifest({ brand: undefined, pages: [{ id: 'a', title: 'A', path: '/' }, { id: 'a', title: 'B', path: '/b' }] }), registration, facts).join(), /duplicate page id/);
});

test('checkManifest: the real icon and brand lists are readable', () => {
  assert.ok(iconNames().includes('database'));
  assert.ok(brandNames().includes('default'));
  assert.ok(Object.keys(currentVersions()).includes('@pongpakbn/ui'));
});

test('driftState: current, behind, outdated and unknown', () => {
  assert.equal(driftState('0.5.0', '0.5.0'), 'current');
  assert.equal(driftState('0.4.0', '0.5.0'), 'behind');
  assert.equal(driftState('0.5.0', '0.5.2'), 'behind');
  assert.equal(driftState('0.9.0', '1.0.0'), 'outdated');
  assert.equal(driftState('0.6.0', '0.5.0'), 'unknown');
  assert.equal(driftState('0.5.0', null), 'unknown');
  assert.equal(driftState('not-a-version', '0.5.0'), 'unknown');
});

test('projectDrift: the badge is the worst package', () => {
  const current = { '@pongpakbn/ui': '0.5.0', '@pongpakbn/tokens': '0.5.0' };
  assert.equal(projectDrift({ '@pongpakbn/ui': '0.5.0', '@pongpakbn/tokens': '0.5.0' }, current).overall, 'current');
  assert.equal(projectDrift({ '@pongpakbn/ui': '0.5.0', '@pongpakbn/tokens': '0.4.0' }, current).overall, 'behind');
  assert.equal(overallDrift(['current', 'unknown', 'outdated', 'behind']), 'outdated');
  assert.equal(overallDrift([]), 'current');
});

test('projectDrift: a project with no @pongpakbn/* package is not adopted, not current', () => {
  const drift = projectDrift({}, { '@pongpakbn/ui': '0.5.0' });
  assert.deepEqual(drift.packages, {});
  assert.equal(drift.overall, 'none');
});

test('buildProjectsFile: shows active and deprecated with a snapshot, hides proposed, retired and snapshot-less', () => {
  const snap = (name) => ({ manifest: manifest({ name }), lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null });
  const entry = (id, status, snapshot) => ({ registration: { ...registration, id, status }, snapshot });
  const { projects } = buildProjectsFile(
    [entry('b', 'active', snap('Bravo')), entry('a', 'deprecated', snap('Alpha')), entry('p', 'proposed', snap('Hidden')), entry('r', 'retired', snap('Gone')), entry('n', 'active', null)],
    { '@pongpakbn/ui': '0.5.0' },
  );
  assert.deepEqual(projects.map((p) => p.name), ['Alpha', 'Bravo']);
  assert.equal(projects[0].designSystem.overall, 'current');
});

// ---------------------------------------------------------------------------------------------
// Project block (maintainer information)
// ---------------------------------------------------------------------------------------------
const info = (over = {}) => ({
  summary: 'Personal budgeting.',
  stack: [{ name: 'next', version: '16.3.6' }],
  commands: [{ name: 'dev', command: 'next dev' }],
  gettingStarted: ['Run npm ci', 'Run npm run dev'],
  environments: [{ name: 'Production', host: 'Vercel', url: 'https://vault.example.dev/' }],
  envVars: [{ name: 'DATABASE_URL', note: 'Connection string' }],
  notes: [{ title: 'Migrations', text: 'Applied by hand in the SQL editor.' }],
  docs: [{ title: 'README.md', path: 'README.md' }, { title: 'Deployments', path: 'docs/deployments/2026-11-21-migration-037.md' }],
  ...over,
});

test('manifest schema: accepts a complete project block and rejects bad shapes', () => {
  assert.deepEqual(validators.manifest(manifest({ project: info() })), []);
  assert.deepEqual(validators.manifest(manifest({ project: {} })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ envVars: [{ name: 'database_url' }] }) })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ envVars: [{ name: 'DATABASE_URL', value: 'x' }] }) })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ summary: 'x'.repeat(401) }) })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ gettingStarted: Array(13).fill('step') }) })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ surprise: true }) })), []);
});

test('looksSecret: flags keys, tokens, credentials and connection strings, not Thai prose or commands', () => {
  assert.deepEqual(looksSecret('ติดตั้งด้วย npm ci แล้วรัน npm run dev'), []);
  assert.deepEqual(looksSecret('migration ติดตั้งผ่าน SQL Editor ห้ามรัน 001 ซ้ำ'), []);
  assert.ok(looksSecret('eyJhbGciOiJIUzI1NiJ9.abcdefghijklmn.signature').length);
  assert.ok(looksSecret('key sk-abcdefghijklmnopqrstuvwx').length);
  assert.ok(looksSecret('AIzaSyA1234567890abcdefghijklmnop').length);
  assert.ok(looksSecret('sb_secret_abcdefghij1234').length);
  assert.ok(looksSecret('ghp_abcdefghijklmnopqrstuvwxyz').length);
  assert.ok(looksSecret('postgres://user:pass@host/db').length);
  assert.ok(looksSecret('https://user:pass@example.com/').length);
  assert.ok(looksSecret('0123456789abcdef0123456789abcdef').length);
  assert.ok(looksSecret('https://abcdefghijklmnopqrst.supabase.co').length);
});

test('isRepoPath: relative paths inside the repository only', () => {
  for (const ok of ['README.md', 'docs/deployments/2026-11-21-migration-037.md', 'docs/a b.md']) assert.equal(isRepoPath(ok), true, ok);
  for (const bad of ['/etc/passwd', '../secret', 'docs/../../x', 'https://example.com/x', 'file:///x', 'a\\b', 'docs//x', '']) assert.equal(isRepoPath(bad), false, bad);
});

test('checkManifest: a secret, a bad doc path, an http environment URL or a duplicate env var rejects the manifest', () => {
  const ok = checkManifest(manifest({ project: info() }), registration, facts);
  assert.deepEqual(ok, []);
  assert.match(checkManifest(manifest({ project: info({ notes: [{ title: 'Key', text: 'use sk-abcdefghijklmnopqrstuvwx' }] }) }), registration, facts).join(), /looks like an sk- API key/);
  assert.match(checkManifest(manifest({ project: info({ docs: [{ title: 'x', path: '../x' }] }) }), registration, facts).join(), /relative path inside the repository/);
  assert.match(checkManifest(manifest({ project: info({ environments: [{ name: 'p', url: 'http://vault.example.dev/' }] }) }), registration, facts).join(), /must use https/);
  assert.match(checkManifest(manifest({ project: info({ envVars: [{ name: 'A' }, { name: 'A' }] }) }), registration, facts).join(), /duplicate env var/);
});

test('buildProjectsFile: passes the project block through and links docs to the repository', () => {
  const entry = (repo) => ({ registration: { ...registration, repo }, snapshot: { manifest: manifest({ project: info() }), lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null } });
  const withRepo = buildProjectsFile([entry('https://github.com/example/vault/')], {}).projects[0].project;
  assert.equal(withRepo.docs[0].url, 'https://github.com/example/vault/blob/HEAD/README.md');
  assert.equal(withRepo.docs[1].url, 'https://github.com/example/vault/blob/HEAD/docs/deployments/2026-11-21-migration-037.md');
  assert.equal(buildProjectsFile([entry(undefined)], {}).projects[0].project.docs[0].url, null);
  const without = { registration, snapshot: { manifest: manifest(), lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null } };
  assert.equal(buildProjectsFile([without], {}).projects[0].project, null);
});

test('manifest schema: accent is a slot from 1 to 6, lang is a language tag, a note level is warning or info', () => {
  assert.deepEqual(validators.manifest(manifest({ accent: 1 })), []);
  assert.deepEqual(validators.manifest(manifest({ accent: 6 })), []);
  for (const bad of [0, 7, 2.5, '3']) assert.notDeepEqual(validators.manifest(manifest({ accent: bad })), [], String(bad));
  assert.deepEqual(validators.manifest(manifest({ project: info({ lang: 'th' }) })), []);
  assert.deepEqual(validators.manifest(manifest({ project: info({ lang: 'en-GB' }) })), []);
  for (const bad of ['', 'Thai', 'th_TH', '1']) assert.notDeepEqual(validators.manifest(manifest({ project: info({ lang: bad }) })), [], bad);
  assert.deepEqual(validators.manifest(manifest({ project: info({ notes: [{ title: 'T', text: 'x', level: 'warning' }, { title: 'U', text: 'y', level: 'info' }, { title: 'V', text: 'z' }] }) })), []);
  assert.notDeepEqual(validators.manifest(manifest({ project: info({ notes: [{ title: 'T', text: 'x', level: 'danger' }] }) })), []);
});

test('buildProjectsFile: carries the accent slot, or null when the project has none', () => {
  const entry = (m) => ({ registration, snapshot: { manifest: m, lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null } });
  assert.equal(buildProjectsFile([entry(manifest({ accent: 3 }))], {}).projects[0].accent, 3);
  assert.equal(buildProjectsFile([entry(manifest())], {}).projects[0].accent, null);
});

test('buildProjectsFile: carries the last health check, or null for an older snapshot without one', () => {
  const check = { at: '2026-11-24T10:05:00.000Z', reachable: true, status: 200, ms: 184 };
  const entry = (lastCheck) => ({ registration, snapshot: { manifest: manifest(), lastSuccessAt: '2026-11-24T10:05:00.000Z', lastError: null, ...(lastCheck ? { lastCheck } : {}) } });
  assert.deepEqual(buildProjectsFile([entry(check)], {}).projects[0].health, check);
  assert.equal(buildProjectsFile([entry(null)], {}).projects[0].health, null);
});

test('withoutTiming: drops only the fields every sync rewrites', async () => {
  const { withoutTiming } = await import('./lib.mjs');
  const snap = (at, ms, extra = {}) => ({ manifest: manifest(), lastSuccessAt: at, lastAttemptAt: at, lastError: null, lastCheck: { at, reachable: true, status: 200, ms }, ...extra });
  assert.deepEqual(withoutTiming(snap('2026-11-24T10:00:00Z', 120)), withoutTiming(snap('2026-11-25T10:00:00Z', 900)));
  assert.notDeepEqual(withoutTiming(snap('2026-11-24T10:00:00Z', 120)), withoutTiming(snap('2026-11-24T10:00:00Z', 120, { lastError: 'HTTP 404' })));
  const down = { ...snap('2026-11-24T10:00:00Z', 120), lastCheck: { at: '2026-11-24T10:00:00Z', reachable: false, status: 503, ms: 120 } };
  assert.notDeepEqual(withoutTiming(snap('2026-11-24T10:00:00Z', 120)), withoutTiming(down));
  assert.notDeepEqual(withoutTiming(snap('2026-11-24T10:00:00Z', 120)), withoutTiming({ ...snap('2026-11-24T10:00:00Z', 120), manifest: manifest({ commit: 'b2c3d4e' }) }));
  const file = (at, ms) => buildProjectsFile([{ registration, snapshot: snap(at, ms) }], {});
  assert.deepEqual(withoutTiming(file('2026-11-24T10:00:00Z', 120)), withoutTiming(file('2026-11-25T10:00:00Z', 900)));
  assert.deepEqual(withoutTiming({ manifest: manifest(), lastError: null }), { manifest: manifest(), lastError: null });
});

test('authProblem: a project with an auth block passes, whatever its status or the date', async () => {
  const { authProblem } = await import('./lib.mjs');
  const auth = { clientId: 'c1', redirectUris: ['https://vault.example.dev/auth/callback'], returnOrigins: ['https://vault.example.dev'] };
  assert.equal(authProblem({ ...registration, auth }, { isNew: true, requiredFrom: '2026-01-01', today: '2026-12-04' }), null);
  assert.deepEqual(validators.registration({ ...registration, auth }), []);
});

test('authProblem: a new registration without auth is an error at once', async () => {
  const { authProblem } = await import('./lib.mjs');
  assert.equal(authProblem(registration, { isNew: true })?.level, 'error');
  assert.equal(authProblem({ ...registration, status: 'proposed' }, { isNew: true })?.level, 'error');
});

test('authProblem: an existing active project warns until the cut-off, then fails from that day on', async () => {
  const { authProblem } = await import('./lib.mjs');
  assert.equal(authProblem(registration, { requiredFrom: null, today: '2027-06-01' })?.level, 'warning');
  assert.equal(authProblem(registration, { requiredFrom: '2027-01-15', today: '2027-01-14' })?.level, 'warning');
  assert.equal(authProblem(registration, { requiredFrom: '2027-01-15', today: '2027-01-15' })?.level, 'error');
  assert.match(authProblem(registration, { requiredFrom: '2027-01-15', today: '2027-01-14' }).message, /required from 2027-01-15/);
});

test('authProblem: existing proposed and deprecated projects are not held to it', async () => {
  const { authProblem } = await import('./lib.mjs');
  assert.equal(authProblem({ ...registration, status: 'proposed' }, { requiredFrom: '2026-01-01', today: '2026-12-04' }), null);
  assert.equal(authProblem({ ...registration, status: 'deprecated' }, { requiredFrom: '2026-01-01', today: '2026-12-04' }), null);
});

test('readAuthPolicy: the shipped policy file is valid', async () => {
  const { readAuthPolicy } = await import('./lib.mjs');
  const { requiredFrom } = readAuthPolicy();
  assert.ok(requiredFrom === null || /^\d{4}-\d{2}-\d{2}$/.test(requiredFrom));
});
