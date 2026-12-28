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

// The smallest project that wds-manifest and wds-check accept.
function writeProject(dir, id, { auth = true } = {}) {
  const origin = `https://${id}.example.com`;
  const files = {
    'package.json': JSON.stringify({
      name: id,
      dependencies: { '@pongpakbn/tokens': '0.19.10', '@pongpakbn/ui': '0.19.10', ...(auth ? { '@pongpakbn/auth': '0.19.10' } : {}) },
      devDependencies: { '@pongpakbn/eslint-plugin': '^0.3.0', '@pongpakbn/stylelint-config': '^0.2.0' },
    }),
    'wds-workspace.config.json': JSON.stringify({ id, name: id, links: { app: `${origin}/` } }),
    '.env.example': auth ? 'WDS_AUTH_CLIENT_ID=\n' : 'DEV_USER_ID=\n',
    'src/app/globals.css': "@import 'tailwindcss';\n@import '@pongpakbn/tokens/preset/default.css';\n",
    'src/shared/env.ts': 'export {};\n',
  };
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
  }
}

describe('@pongpakbn/workspace-kit CLI integration', () => {
  it('wds-manifest generates valid public/wds-workspace.json, detects auth/compliance, verifies --check, and blocks secrets', () => {
    const dir = makeTempDir();
    writeProject(dir, 'ops-console');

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

  it('wds-check passes on a clean project and catches lockstep drift, vendor/*.tgz, emoji, missing manifest, and missing packages', () => {
    const dir = makeTempDir();
    writeProject(dir, 'ledger-app');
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

  it('wds-manifest detects custom auth, compat theme, and wds-allow counts', () => {
    const dir = makeTempDir();
    writeProject(dir, 'legacy-app');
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

  it('a project without auth needs --allow-no-auth', () => {
    const dir = makeTempDir();
    writeProject(dir, 'career-app', { auth: false });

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
  });
});
