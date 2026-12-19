import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ESLint } from 'eslint';
import eslintConfig, { base, next, library } from '../src/index.js';

async function lintText(code, filePath, config) {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: config,
  });
  const results = await eslint.lintText(code, { filePath });
  return results[0].messages.map((m) => m.ruleId);
}

describe('@pongpakbn/eslint-config', () => {
  it('exports base, next, and library flat config arrays', () => {
    assert.ok(Array.isArray(base));
    assert.ok(Array.isArray(next));
    assert.ok(Array.isArray(library));
    assert.equal(eslintConfig.configs.next, next);
    assert.equal(eslintConfig.configs.base, base);
    assert.equal(eslintConfig.configs.library, library);
  });

  it('enforces WDS design system rules from @pongpakbn/eslint-plugin', async () => {
    const rules = await lintText(
      'export const Box = () => <div className="bg-blue-600 p-[13px]" />;',
      'src/components/box.jsx',
      next,
    );
    assert.ok(rules.includes('wds/color-utility-role'));
    assert.ok(rules.includes('wds/no-arbitrary-values'));
  });

  it('parses TypeScript syntax in .ts files', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: base });
    const [result] = await eslint.lintText(
      'export const value: number = 1;\nexport type Row = { id: string };\n',
      { filePath: 'src/domain/row.ts' },
    );
    assert.equal(result.messages.filter((m) => m.fatal).length, 0);
  });

  it('enforces kebab-case filenames and accepts Next.js dynamic routes', async () => {
    const bad = await lintText('export const value = 1;', 'src/features/UserProfile.js', base);
    assert.ok(bad.includes('workspace/filename-kebab-case'));

    const badSnake = await lintText('export const value = 1;', 'src/features/user_service.js', base);
    assert.ok(badSnake.includes('workspace/filename-kebab-case'));

    const good = await lintText('export const value = 1;', 'src/features/user-profile.test.js', base);
    assert.deepEqual(good, []);

    const goodDynamic = await lintText('export const GET = () => null;', 'src/app/auth/[...auth]/route.js', next);
    assert.deepEqual(goodDynamic, []);
  });

  it('enforces camelCase identifiers while allowing UPPER_SNAKE_CASE constants and snake_case object properties', async () => {
    const bad = await lintText('const user_name = "alice"; export { user_name };', 'src/shared/naming.js', base);
    assert.ok(bad.includes('camelcase'));

    const good = await lintText(
      'const MAX_RETRIES = 3; const row = { user_id: "1" }; export const userId = row.user_id + MAX_RETRIES;',
      'src/shared/naming.js',
      base,
    );
    assert.deepEqual(good, []);
  });

  it('blocks client/UI modules from importing server/, shared/db*, and server-only', async () => {
    const useClientServer = await lintText(
      "'use client';\nimport { listOrders } from './server/service';\nexport const x = listOrders;",
      'src/features/orders/order-list.jsx',
      next,
    );
    assert.ok(useClientServer.includes('workspace/no-server-in-client'));

    const useClientNode = await lintText(
      "'use client';\nimport fs from 'node:fs';\nexport const x = fs;",
      'src/features/orders/order-list.jsx',
      next,
    );
    assert.ok(useClientNode.includes('workspace/no-server-in-client'));

    const componentDb = await lintText(
      "import { db } from '@/shared/db';\nexport const x = db;",
      'src/components/order-card.jsx',
      next,
    );
    assert.ok(componentDb.includes('workspace/no-server-in-client'));
    assert.ok(componentDb.includes('no-restricted-imports'));

    const componentServerOnly = await lintText(
      "import 'server-only';\nexport const x = 1;",
      'src/components/order-card.jsx',
      next,
    );
    assert.ok(componentServerOnly.includes('workspace/no-server-in-client'));
    assert.ok(componentServerOnly.includes('no-restricted-imports'));

    // Server files ARE allowed to import server-only, server/, and shared/db
    const serverAllowed = await lintText(
      "import 'server-only';\nimport { db } from '@/shared/db';\nimport { repo } from './server/repository';\nexport const run = () => [db, repo];",
      'src/features/orders/actions.js',
      next,
    );
    assert.deepEqual(serverAllowed, []);
  });

  it('warns on console.log in library preset', async () => {
    const msgs = await lintText('export function hi() { console.log("hi"); }', 'src/index.js', library);
    assert.ok(msgs.includes('no-console'));
  });
});
