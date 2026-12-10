#!/usr/bin/env node
// Grant GitHub Actions Read access for a child repository on every published @pongpakbn/* package.
//
// Usage:
//   node tools/registry/grant-access.mjs --repo Pongpakbn/my-app [--owner Pongpakbn] [--dry-run]
//   node tools/registry/grant-access.mjs --repo Pongpakbn/my-app --packages tokens,ui,icons
//
// Note: GitHub's personal-account package Actions access endpoint requires a classic PAT or `gh` CLI
// authenticated with `write:packages` + `repo` scope. Under a GitHub Organization, switch visibility
// to Internal or grant org-wide Actions access instead.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

export function listPublishedPackageNames() {
  const names = [];
  const scan = (baseDir) => {
    if (!fs.existsSync(baseDir)) return;
    for (const dir of fs.readdirSync(baseDir, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue;
      const pkgPath = path.join(baseDir, dir.name, 'package.json');
      if (!fs.existsSync(pkgPath)) continue;
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.name?.startsWith('@pongpakbn/') && !pkg.private) {
        names.push(pkg.name.replace(/^@pongpakbn\//, ''));
      }
    }
  };
  scan(path.join(root, 'packages'));
  scan(path.join(root, 'packages/brands'));
  return names.sort();
}

export function buildGrantCommands({ owner, repo, packages }) {
  const settingsUrl = (pkg) => `https://github.com/users/${encodeURIComponent(owner)}/packages/npm/${encodeURIComponent(pkg)}/settings`;
  return packages.map((pkg) => ({
    pkg,
    // Look up repository id once via `gh api repos/<owner>/<repo> --jq .id` and attach Actions access,
    // or print the exact settings URL for personal accounts where the REST endpoint is org-only.
    apiArgs: ['api', '-X', 'PUT', `/users/${owner}/packages/npm/${pkg}/actions/access/${repo}`],
    settingsUrl: settingsUrl(pkg),
  }));
}

function parseArgs(argv) {
  const flag = (n) => argv.includes(`--${n}`);
  const opt = (n, fallback = '') => (flag(n) ? argv[argv.indexOf(`--${n}`) + 1] ?? '' : fallback);
  return {
    help: flag('help') || flag('h'),
    dryRun: flag('dry-run'),
    repo: opt('repo'),
    owner: opt('owner', 'Pongpakbn'),
    packages: opt('packages'),
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.repo) {
    console.log('Usage: node tools/registry/grant-access.mjs --repo <owner/repo> [--owner Pongpakbn] [--packages a,b] [--dry-run]');
    process.exit(opts.help ? 0 : 1);
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(opts.repo)) {
    console.error(`error  invalid --repo format (expected owner/name): ${opts.repo}`);
    process.exit(1);
  }
  const packages = opts.packages
    ? opts.packages.split(',').map((s) => s.trim()).filter(Boolean)
    : listPublishedPackageNames();

  const commands = buildGrantCommands({ owner: opts.owner, repo: opts.repo, packages });
  console.log(`grant-access: ${packages.length} @pongpakbn/* package(s) for ${opts.repo}${opts.dryRun ? ' (dry-run)' : ''}`);

  let failed = 0;
  for (const item of commands) {
    if (opts.dryRun) {
      console.log(`  [dry-run] gh ${item.apiArgs.join(' ')}`);
      console.log(`            fallback UI: ${item.settingsUrl}`);
      continue;
    }
    try {
      execFileSync('gh', item.apiArgs, { stdio: 'pipe', encoding: 'utf8' });
      console.log(`  OK   @pongpakbn/${item.pkg}`);
    } catch (err) {
      failed++;
      const detail = (err.stderr || err.message || '').toString().trim().split('\n')[0];
      console.warn(`  WARN @pongpakbn/${item.pkg}: ${detail}`);
      console.warn(`       Grant Read under Manage Actions access at: ${item.settingsUrl}`);
    }
  }
  if (failed > 0 && !opts.dryRun) {
    console.error(`\n${failed} package(s) require manual confirmation or org migration (see docs/adr/0001-package-distribution-and-manager.md).`);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
