import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));

describe('@pongpakbn/tsconfig', () => {
  it('base.json enables all required strict compiler flags', () => {
    const base = readJson('base.json');
    assert.equal(base.compilerOptions.strict, true);
    assert.equal(base.compilerOptions.noUncheckedIndexedAccess, true);
    assert.equal(base.compilerOptions.verbatimModuleSyntax, true);
    assert.equal(base.compilerOptions.skipLibCheck, true);
    assert.equal(base.compilerOptions.isolatedModules, true);
    assert.equal(base.compilerOptions.esModuleInterop, true);
  });

  it('nextjs.json extends base.json with Next.js settings', () => {
    const nextjs = readJson('nextjs.json');
    assert.equal(nextjs.extends, './base.json');
    assert.equal(nextjs.compilerOptions.noEmit, true);
    assert.equal(nextjs.compilerOptions.jsx, 'preserve');
    assert.deepEqual(nextjs.compilerOptions.plugins, [{ name: 'next' }]);
  });

  it('library.json extends base.json with declaration output', () => {
    const lib = readJson('library.json');
    assert.equal(lib.extends, './base.json');
    assert.equal(lib.compilerOptions.declaration, true);
    assert.equal(lib.compilerOptions.declarationMap, true);
    assert.equal(lib.compilerOptions.sourceMap, true);
  });
});
