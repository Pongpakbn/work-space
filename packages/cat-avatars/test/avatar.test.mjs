import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { CatAvatar, catAvatars, catAvatarIds, getCatAvatarSrc, isCatAvatarId } from '../dist/index.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const render = (props) => renderToStaticMarkup(React.createElement(CatAvatar, props));

test('the eight approved cats are available with real transparent, circle-safe assets', async () => {
  assert.deepEqual([...catAvatarIds], ['ginger', 'siamese', 'calico', 'tuxedo', 'british', 'persian', 'ragdoll', 'tabby']);
  assert.equal(new Set(catAvatars.map((cat) => cat.file)).size, 8);
  for (const cat of catAvatars) {
    const { data, info } = await sharp(path.join(root, 'assets', cat.file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [512, 512]);
    assert.equal(data[3], 0);
    let content = 0;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) if (data[(y * 512 + x) * 4 + 3] > 32) {
      content++;
      assert.ok(Math.hypot(x - 256, y - 256) <= 241, `${cat.id}: content would be clipped by circle`);
    }
    assert.ok(content > 10000, `${cat.id}: expected an opaque cat, not an empty image`);
    assert.match(render({ cat: cat.id, alt: cat.name }), new RegExp(`src="/cat-avatars/${cat.file}"`));
  }
});

test('the default is a decorative 40px Marmalade with fixed dimensions and a cream circle', () => {
  const html = render({});
  assert.match(html, /alt=""/);
  assert.match(html, /width="40" height="40"/);
  assert.match(html, /data-cat-avatar="ginger"/);
  assert.match(html, /border-radius:50%/);
  assert.match(html, /background-color:#F9EBDD/);
  assert.doesNotMatch(html, /filter:|invert|onload|onerror/);
});

test('named images, custom sizes, custom colors and DOM attributes survive SSR', () => {
  const html = render({ cat: 'calico', size: 56, background: '#abcdef', alt: 'โปรไฟล์ Max & Mint', className: 'profile', title: 'Profile', loading: 'lazy', 'data-user': '42' });
  assert.match(html, /alt="โปรไฟล์ Max &amp; Mint"/);
  assert.match(html, /width="56" height="56"/);
  assert.match(html, /background-color:#abcdef/);
  assert.match(html, /class="profile"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /data-user="42"/);
  const ariaNamed = render({ 'aria-label': 'User profile' });
  assert.match(ariaNamed, /aria-label="User profile"/);
  assert.doesNotMatch(ariaNamed, /alt=""/);
});

test('asset URLs work under an app base path and a shared CDN without server filesystem URLs', () => {
  assert.equal(getCatAvatarSrc('siamese', '/portal/cats/'), '/portal/cats/cat-siamese.webp');
  assert.equal(getCatAvatarSrc('british', 'https://assets.example.test/cats/v1///'), 'https://assets.example.test/cats/v1/cat-british.webp');
  const html = render({ cat: 'tuxedo', assetBaseUrl: '/another-app/avatars', background: 'transparent' });
  assert.match(html, /src="\/another-app\/avatars\/cat-tuxedo.webp"/);
  assert.match(html, /background-color:transparent/);
  assert.doesNotMatch(html, /file:|localhost|127\.0\.0\.1|C:/);
});

test('stale account IDs fall back to Marmalade and invalid image sizes fail clearly', () => {
  assert.equal(isCatAvatarId('ginger'), true);
  for (const value of ['removed-cat', '__proto__', null, 1]) assert.equal(isCatAvatarId(value), false);
  assert.match(render({ cat: 'removed-cat' }), /data-cat-avatar="ginger"/);
  for (const size of [0, -10, NaN, Infinity, 'huge']) assert.throws(() => render({ size }), /positive finite/);
});

test('the module can be imported in the React Server Components environment', () => {
  execFileSync(process.execPath, ['--conditions=react-server', '--input-type=module', '-e', "import { CatAvatar } from './dist/index.js'; if (typeof CatAvatar !== 'function') process.exit(1);"], { cwd: root, stdio: 'pipe' });
});

test('the asset-copy command is portable, idempotent, and checks conflicts before any write', () => {
  const tempRoot = path.join(root, '.tmp'); fs.mkdirSync(tempRoot, { recursive: true });
  const dir = fs.mkdtempSync(path.join(tempRoot, 'asset-copy-'));
  const copy = (to, force = false) => spawnSync(process.execPath, ['scripts/copy-assets.mjs', '--to', to, ...(force ? ['--force'] : [])], { cwd: root, encoding: 'utf8' });
  try {
    const clean = path.join(dir, 'consumer/public/cat-avatars');
    assert.equal(copy(clean).status, 0);
    assert.equal(fs.readdirSync(clean).length, 8);
    assert.match(copy(clean).stdout, /0 copied, 8 already current/);
    const conflict = path.join(dir, 'other-site/public/cats'); fs.mkdirSync(conflict, { recursive: true });
    fs.writeFileSync(path.join(conflict, 'cat-ginger.webp'), 'unrelated-file');
    const failed = copy(conflict);
    assert.notEqual(failed.status, 0);
    assert.match(failed.stderr, /Refusing to overwrite/);
    assert.deepEqual(fs.readdirSync(conflict), ['cat-ginger.webp']);
    assert.equal(copy(conflict, true).status, 0);
    for (const cat of catAvatars) assert.deepEqual(fs.readFileSync(path.join(conflict, cat.file)), fs.readFileSync(path.join(root, 'assets', cat.file)));
  } finally {
    const resolved = fs.realpathSync(dir);
    if (!resolved.startsWith(fs.realpathSync(tempRoot) + path.sep)) throw new Error('Temporary cleanup escaped the test directory.');
    fs.rmSync(resolved, { recursive: true, force: true });
    if (fs.existsSync(tempRoot) && fs.readdirSync(tempRoot).length === 0) fs.rmdirSync(tempRoot);
  }
});
