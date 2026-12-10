// Run with: node --test tools/token-lint/token-lint.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLOWED, MODES, buildCascade, flatten, isPublic, listBrands, refsIn } from '../../packages/tokens/build/cascade.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

test('listBrands lists default first and includes mono', () => {
  const brands = listBrands();
  assert.equal(brands[0], 'default');
  assert.ok(brands.includes('mono'));
  assert.ok(brands.length >= 4);
});

test('flatten does not inherit file-root $description, but inherits group $description below root', () => {
  const tree = {
    $description: 'File header description',
    space: {
      $type: 'dimension',
      inset: {
        $description: 'Padding inside a container',
        md: { $value: '1rem' },
      },
      bare: { $value: '0.5rem' },
    },
  };
  const flat = Object.fromEntries(flatten(tree, 'test.tokens.json').map((t) => [t.path, t]));
  assert.equal(flat['space.inset.md'].description, 'Padding inside a container');
  assert.equal(flat['space.inset.md'].type, 'dimension');
  assert.equal(flat['space.bare'].description, undefined);
});

test('refsIn extracts references from strings, arrays, and composite objects', () => {
  assert.deepEqual(refsIn('{color.gray.900}'), ['color.gray.900']);
  assert.deepEqual(refsIn(['{a.b}', '{c.d}']), ['a.b', 'c.d']);
  assert.deepEqual(refsIn({ fontFamily: '{typography.family.body}', fontSize: '{font.size.300}' }), [
    'typography.family.body',
    'font.size.300',
  ]);
  assert.deepEqual(refsIn(400), []);
});

test('buildCascade produces zero errors for every brand x mode and respects layer visibility', () => {
  for (const brand of listBrands()) {
    for (const mode of MODES) {
      const errors = [];
      const tokens = buildCascade(brand, mode, {}, (e) => errors.push(e));
      assert.deepEqual(errors, [], `${brand}/${mode}`);
      const primary = tokens.get('color.text.primary');
      assert.ok(primary && isPublic(primary));
      const prim = tokens.get('color.blue.600');
      assert.ok(prim && !isPublic(prim));
      assert.deepEqual(ALLOWED.component, ['semantic', 'component']);
    }
  }
});

test('validate.mjs passes cleanly and emits no emoji characters in generated contrast-matrix.md', () => {
  execFileSync(process.execPath, [path.join(here, 'validate.mjs'), '--quiet'], { cwd: root, stdio: 'pipe' });
  const matrix = fs.readFileSync(path.join(here, 'out/contrast-matrix.md'), 'utf8');
  assert.match(matrix, /0 failing\./);
  assert.doesNotMatch(matrix, /\p{Extended_Pictographic}/u);
  assert.match(matrix, /action\.secondary\.border/);
  assert.match(matrix, /table\.header-foreground/);
});
