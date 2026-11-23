// Run with: npm run registry:test (node's built-in test runner; no extra dependency).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createValidators, checkManifest, driftState, overallDrift, projectDrift, buildProjectsFile, iconNames, brandNames, currentVersions } from './lib.mjs';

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
  assert.notDeepEqual(validators.manifest(manifest({ designSystem: {} })), []);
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
