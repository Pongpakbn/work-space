import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => path.join(pkgRoot, 'bin', `${name}.mjs`);

const tempDirs = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wds-kit-test-'));
  tempDirs.push(dir);
  return dir;
}

function runCli(name, args = []) {
  try {
    const stdout = execFileSync(process.execPath, [bin(name), ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, stdout, stderr: '' };
  } catch (error) {
    return {
      status: error.status ?? 1,
      stdout: String(error.stdout ?? ''),
      stderr: String(error.stderr ?? ''),
    };
  }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('@pongpakbn/workspace-kit CLI integration', () => {
  it('wds-init scaffolds full standardized project layout and respects --force', () => {
    const dir = makeTempDir();
    const res = runCli('wds-init', [
      '--dir',
      dir,
      '--id',
      'billing-portal',
      '--name',
      'Billing Portal',
      '--origin',
      'https://billing.example.com',
    ]);
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /Billing Portal/);

    const expectedFiles = [
      '.npmrc',
      '.mise.toml',
      'package.json',
      'tsconfig.json',
      'eslint.config.mjs',
      'stylelint.config.mjs',
      'next.config.mjs',
      'lefthook.yml',
      'AGENTS.md',
      'CLAUDE.md',
      '.env.example',
      'wds-workspace.config.json',
      'src/app/globals.css',
      'src/app/layout.tsx',
      'src/app/auth/[...auth]/route.ts',
      'src/app/api/health/route.ts',
      'src/app/api/v1/README.md',
      'src/features/example/schema.ts',
      'src/features/example/actions.ts',
      'src/features/example/server/service.ts',
      'src/features/example/server/repository.ts',
      'src/shared/env.ts',
      'src/shared/auth.ts',
      'proxy.ts',
      '.github/workflows/wds-check.yml',
      '.github/dependabot.yml',
      'registry-entry.json',
    ];
    for (const rel of expectedFiles) {
      assert.ok(fs.existsSync(path.join(dir, rel)), `Expected ${rel} to exist`);
    }

    const globalsCss = fs.readFileSync(path.join(dir, 'src/app/globals.css'), 'utf8');
    assert.match(globalsCss, /@pongpakbn\/tokens\/preset\/default\.css/);

    const authRoute = fs.readFileSync(path.join(dir, 'src/app/auth/[...auth]/route.ts'), 'utf8');
    assert.match(authRoute, /createAuthRouteHandler/);

    const registryEntry = JSON.parse(fs.readFileSync(path.join(dir, 'registry-entry.json'), 'utf8'));
    assert.equal(registryEntry.id, 'billing-portal');
    assert.equal(registryEntry.manifestUrl, 'https://billing.example.com/wds-workspace.json');
    assert.deepEqual(registryEntry.auth.redirectUris, ['https://billing.example.com/auth/callback']);

    // Without --force, existing custom edits are preserved
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# custom\n', 'utf8');
    const second = runCli('wds-init', ['--dir', dir, '--id', 'billing-portal']);
    assert.equal(second.status, 0);
    assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), '# custom\n');

    // With --force, files are overwritten
    const third = runCli('wds-init', ['--dir', dir, '--id', 'billing-portal', '--force']);
    assert.equal(third.status, 0);
    assert.match(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /wds-rules-version/);
  });

  it('wds-manifest generates valid public/wds-workspace.json, detects auth/compliance, verifies --check, and blocks secrets', () => {
    const dir = makeTempDir();
    assert.equal(
      runCli('wds-init', ['--dir', dir, '--id', 'ops-console', '--origin', 'https://ops.example.com']).status,
      0,
    );

    const gen = runCli('wds-manifest', ['--dir', dir]);
    assert.equal(gen.status, 0, gen.stderr);

    const manifestPath = path.join(dir, 'public/wds-workspace.json');
    assert.ok(fs.existsSync(manifestPath));
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    assert.equal(manifest.manifestVersion, 1);
    assert.equal(manifest.id, 'ops-console');
    assert.equal(manifest.brand, 'default');
    assert.equal(manifest.auth.provider, 'workspace-sso');
    assert.equal(manifest.auth.packageVersion, '0.19.10');
    assert.deepEqual(manifest.compliance, {
      eslintPlugin: true,
      stylelintConfig: true,
      strictTheme: true,
      wdsAllowCount: 0,
      emojiViolations: 0,
    });
    assert.ok(manifest.project.envVars.some((v) => v.name === 'WDS_AUTH_CLIENT_ID'));

    // --check passes right after generation
    const checkOk = runCli('wds-manifest', ['--dir', dir, '--check']);
    assert.equal(checkOk.status, 0, checkOk.stderr);

    // Tamper with manifest -> --check fails
    manifest.name = 'Drifted Name';
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    const checkDrifted = runCli('wds-manifest', ['--dir', dir, '--check']);
    assert.equal(checkDrifted.status, 1);
    assert.match(checkDrifted.stderr, /out of date/);

    // Secret in config -> manifest generation fails
    const cfgPath = path.join(dir, 'wds-workspace.config.json');
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    cfg.description = 'Leaked token ghp_1234567890abcdefghijklmnop';
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf8');
    const secretRes = runCli('wds-manifest', ['--dir', dir]);
    assert.equal(secretRes.status, 1);
    assert.match(secretRes.stderr, /Potential secret detected/);
  });

  it('wds-check passes on clean scaffold and catches lockstep drift, vendor/*.tgz, emoji, missing manifest, and missing packages', () => {
    const dir = makeTempDir();
    assert.equal(runCli('wds-init', ['--dir', dir, '--id', 'ledger-app']).status, 0);
    assert.equal(runCli('wds-manifest', ['--dir', dir]).status, 0);

    const passRes = runCli('wds-check', ['--dir', dir, '--json']);
    assert.equal(passRes.status, 0, passRes.stdout + passRes.stderr);
    const passReport = JSON.parse(passRes.stdout);
    assert.equal(passReport.ok, true);
    assert.equal(passReport.checks.length, 5);

    // 1. Introduce lockstep drift + vendor/*.tgz + remove @pongpakbn/auth
    const pkgPath = path.join(dir, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    pkg.dependencies['@pongpakbn/ui'] = '0.15.0';
    pkg.dependencies['some-local'] = 'file:vendor/some-local-1.0.0.tgz';
    delete pkg.dependencies['@pongpakbn/auth'];
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

    // 2. Introduce an emoji violation in source
    fs.writeFileSync(
      path.join(dir, 'src/shared/banner.ts'),
      `export const banner = 'Launch ${String.fromCodePoint(0x1f680)}';\n`,
      'utf8',
    );

    // 3. Delete manifest
    fs.rmSync(path.join(dir, 'public/wds-workspace.json'));

    const failRes = runCli('wds-check', ['--dir', dir, '--json']);
    assert.equal(failRes.status, 1);
    const failReport = JSON.parse(failRes.stdout);
    assert.equal(failReport.ok, false);
    const failedNames = failReport.checks.filter((c) => !c.ok).map((c) => c.name);
    assert.deepEqual(failedNames.sort(), [
      'lockstep',
      'manifest',
      'no-emoji',
      'no-vendor-tgz',
      'required-packages',
    ]);
  });

  it('wds-sync-rules writes versioned AGENTS.md and CLAUDE.md and validates via --check', () => {
    const dir = makeTempDir();

    // Missing files -> --check fails
    const before = runCli('wds-sync-rules', ['--dir', dir, '--check']);
    assert.equal(before.status, 1);
    assert.match(before.stderr, /missing/);

    // Sync creates both files
    const sync = runCli('wds-sync-rules', ['--dir', dir]);
    assert.equal(sync.status, 0, sync.stderr);
    const agents = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
    const claude = fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8');
    assert.match(agents, /wds-rules-version: 1/);
    assert.match(agents, /kebab-case/);
    assert.match(agents, /camelCase/);
    assert.match(agents, /PascalCase/);
    assert.match(agents, /snake_case/);
    assert.match(agents, /\/api\/v1\//);
    assert.match(claude, /wds-rules-version: 1/);

    // --check now passes
    const after = runCli('wds-sync-rules', ['--dir', dir, '--check']);
    assert.equal(after.status, 0, after.stderr);

    // Drift detected when modified
    fs.appendFileSync(path.join(dir, 'CLAUDE.md'), '\n# extra\n', 'utf8');
    const drifted = runCli('wds-sync-rules', ['--dir', dir, '--check']);
    assert.equal(drifted.status, 1);
    assert.match(drifted.stderr, /out_of_date/);
  });

  it('wds-manifest detects custom auth, compat theme, wds-allow counts, and wds-init validates inputs', () => {
    const dir = makeTempDir();
    const badId = runCli('wds-init', ['--dir', dir, '--id', 'Not_Kebab']);
    assert.equal(badId.status, 1);

    const badOrigin = runCli('wds-init', ['--dir', dir, '--id', 'good-id', '--origin', 'http://example.com']);
    assert.equal(badOrigin.status, 1);

    assert.equal(runCli('wds-init', ['--dir', dir, '--id', 'legacy-app']).status, 0);
    const pkgPath = path.join(dir, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    delete pkg.dependencies['@pongpakbn/auth'];
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

    fs.writeFileSync(
      path.join(dir, 'src/app/globals.css'),
      "@import 'tailwindcss';\n@import '@pongpakbn/tokens/tailwind/theme-compat.css';\n",
      'utf8',
    );
    fs.writeFileSync(
      path.join(dir, 'src/shared/legacy-login.ts'),
      '// wds-allow: legacy migration\nexport const run = (sb: any) => sb.auth.signInWithPassword({ email: "a", password: "b" });\n',
      'utf8',
    );

    const gen = runCli('wds-manifest', ['--dir', dir]);
    assert.equal(gen.status, 0, gen.stderr);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'public/wds-workspace.json'), 'utf8'));
    assert.equal(manifest.auth.provider, 'custom');
    assert.equal(manifest.compliance.strictTheme, false);
    assert.equal(manifest.compliance.wdsAllowCount, 1);
    assert.equal(manifest.compliance.emojiViolations, 0);
  });

  it('wds-init --auth none scaffolds without SSO, keeps one auth seam, and wds-check needs --allow-no-auth', () => {
    const dir = makeTempDir();
    const res = runCli('wds-init', ['--dir', dir, '--id', 'career-app', '--auth', 'none']);
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /--auth none/);

    for (const rel of ['proxy.ts', 'registry-entry.json', 'src/app/auth/[...auth]/route.ts']) {
      assert.ok(!fs.existsSync(path.join(dir, rel)), `Expected ${rel} to be absent`);
    }
    for (const rel of ['src/shared/auth.ts', 'src/shared/env.ts', 'src/app/layout.tsx', '.env.example']) {
      assert.ok(fs.existsSync(path.join(dir, rel)), `Expected ${rel} to exist`);
    }

    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    assert.ok(!('@pongpakbn/auth' in pkg.dependencies));
    assert.equal(pkg.scripts['wds:check'], 'wds-check --allow-no-auth');

    const authStub = fs.readFileSync(path.join(dir, 'src/shared/auth.ts'), 'utf8');
    assert.match(authStub, /getCurrentSession/);
    assert.match(authStub, /DEV_USER_ID/);
    assert.doesNotMatch(authStub, /from '@pongpakbn\/auth/);

    const envFile = fs.readFileSync(path.join(dir, '.env.example'), 'utf8');
    assert.match(envFile, /DEV_USER_ID=/);
    assert.doesNotMatch(envFile, /WDS_AUTH_/);

    const css = fs.readFileSync(path.join(dir, 'src/app/globals.css'), 'utf8');
    assert.doesNotMatch(css, /@pongpakbn\/auth/);
    assert.match(css, /@pongpakbn\/ui\/styles\.css/);

    assert.equal(runCli('wds-manifest', ['--dir', dir]).status, 0);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'public/wds-workspace.json'), 'utf8'));
    assert.equal(manifest.auth.provider, 'none');

    // Default check fails: this is the guard against deploying an app with no sign-in.
    const strict = runCli('wds-check', ['--dir', dir, '--json']);
    assert.equal(strict.status, 1);
    const strictFailed = JSON.parse(strict.stdout).checks.filter((c) => !c.ok).map((c) => c.name);
    assert.deepEqual(strictFailed, ['required-packages']);

    const relaxed = runCli('wds-check', ['--dir', dir, '--json', '--allow-no-auth']);
    assert.equal(relaxed.status, 0, relaxed.stdout + relaxed.stderr);
    const relaxedReport = JSON.parse(relaxed.stdout);
    assert.equal(relaxedReport.ok, true);
    assert.match(relaxedReport.checks.find((c) => c.name === 'required-packages').message, /WARNING/);

    // The generated hook and CI call the relaxed form.
    assert.match(fs.readFileSync(path.join(dir, 'lefthook.yml'), 'utf8'), /wds-check --allow-no-auth/);
    assert.match(fs.readFileSync(path.join(dir, '.github/workflows/wds-check.yml'), 'utf8'), /wds-check --allow-no-auth/);
  });

  it('wds-init rejects an unknown --auth mode and keeps sso as the default', () => {
    const bad = runCli('wds-init', ['--dir', makeTempDir(), '--id', 'x-app', '--auth', 'basic']);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Invalid --auth/);

    const dir = makeTempDir();
    assert.equal(runCli('wds-init', ['--dir', dir, '--id', 'x-app']).status, 0);
    assert.ok(fs.existsSync(path.join(dir, 'proxy.ts')));
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    assert.ok('@pongpakbn/auth' in pkg.dependencies);
    assert.equal(pkg.scripts['wds:check'], 'wds-check');
  });
});
