import fs from 'node:fs';
import path from 'node:path';
import {
  FIXED_DESIGN_GROUP,
  REQUIRED_DEV_PACKAGES,
  REQUIRED_RUNTIME_PACKAGES,
  normalizeSemver,
  readJsonFile,
  scanEmojiViolations,
  walkFiles,
} from './shared.mjs';
import { validateManifest } from './manifest.mjs';

export function checkLockstep(pkg) {
  const declared = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
  };
  const found = {};
  for (const name of FIXED_DESIGN_GROUP) {
    if (name in declared) {
      found[name] = normalizeSemver(declared[name]) ?? declared[name];
    }
  }
  const uniqueVersions = new Set(Object.values(found));
  if (uniqueVersions.size > 1) {
    const summary = Object.entries(found)
      .map(([name, version]) => `${name}@${version}`)
      .join(', ');
    return {
      ok: false,
      name: 'lockstep',
      message: `Fixed @pongpakbn/* design packages are out of lockstep: ${summary}`,
    };
  }
  return {
    ok: true,
    name: 'lockstep',
    message:
      uniqueVersions.size === 1
        ? `All ${Object.keys(found).length} fixed design packages pinned at ${[...uniqueVersions][0]}`
        : 'No fixed design packages declared',
  };
}

export function checkNoVendorTgz(dir, pkg) {
  const issues = [];
  for (const section of ['dependencies', 'devDependencies', 'optionalDependencies', 'overrides']) {
    const map = pkg[section];
    if (!map || typeof map !== 'object') continue;
    for (const [name, spec] of Object.entries(map)) {
      if (typeof spec === 'string' && (/(?:^|\/)vendor\//i.test(spec) || /\.tgz(?:$|[?#])/i.test(spec) || spec.startsWith('file:') && spec.endsWith('.tgz'))) {
        issues.push(`${section}.${name}: "${spec}"`);
      }
    }
  }

  const vendorDir = path.join(dir, 'vendor');
  if (fs.existsSync(vendorDir)) {
    const tarballs = walkFiles(vendorDir, (full) => full.endsWith('.tgz'));
    for (const tgz of tarballs) {
      issues.push(`Committed tarball: ${path.relative(dir, tgz).replace(/\\/g, '/')}`);
    }
  }

  if (issues.length > 0) {
    return {
      ok: false,
      name: 'no-vendor-tgz',
      message: `Forbidden vendor/*.tgz references found: ${issues.join('; ')}`,
    };
  }
  return { ok: true, name: 'no-vendor-tgz', message: 'No vendor/*.tgz dependencies or tarballs found' };
}

export function checkNoEmoji(dir) {
  const { count, violations } = scanEmojiViolations(dir);
  if (count > 0) {
    const sample = violations
      .slice(0, 5)
      .map((v) => `${v.file}:${v.line}`)
      .join(', ');
    return {
      ok: false,
      name: 'no-emoji',
      message: `Found ${count} emoji violation(s): ${sample}${count > 5 ? ', ...' : ''}`,
      violations,
    };
  }
  return { ok: true, name: 'no-emoji', message: '0 emoji violations across source files', violations: [] };
}

export function checkWorkspaceManifest(dir, manifestRelPath = 'public/wds-workspace.json') {
  const fullPath = path.resolve(dir, manifestRelPath);
  if (!fs.existsSync(fullPath)) {
    return {
      ok: false,
      name: 'manifest',
      message: `Missing ${manifestRelPath}. Run wds-manifest to generate it.`,
    };
  }
  let manifest;
  try {
    manifest = readJsonFile(fullPath);
  } catch {
    return {
      ok: false,
      name: 'manifest',
      message: `${manifestRelPath} contains invalid JSON`,
    };
  }
  const errors = validateManifest(manifest);
  if (errors.length > 0) {
    return {
      ok: false,
      name: 'manifest',
      message: `${manifestRelPath} failed validation: ${errors.join('; ')}`,
    };
  }
  return { ok: true, name: 'manifest', message: `${manifestRelPath} is valid` };
}

export function checkRequiredPackages(pkg, { allowNoAuth = false } = {}) {
  const deps = pkg.dependencies ?? {};
  const devDeps = pkg.devDependencies ?? {};
  const all = { ...deps, ...devDeps };
  const missing = [];

  const skipped = [];
  for (const name of REQUIRED_RUNTIME_PACKAGES) {
    if (name in deps) continue;
    if (allowNoAuth && name === '@pongpakbn/auth') {
      skipped.push(name);
      continue;
    }
    missing.push(`${name} (dependencies)`);
  }
  if (!('@pongpakbn/eslint-plugin' in all) && !('@pongpakbn/eslint-config' in all)) {
    missing.push('@pongpakbn/eslint-plugin or @pongpakbn/eslint-config (devDependencies)');
  }
  for (const name of REQUIRED_DEV_PACKAGES) {
    if (!(name in all)) missing.push(`${name} (devDependencies)`);
  }

  if (missing.length > 0) {
    return {
      ok: false,
      name: 'required-packages',
      message: `Missing required Workspace packages: ${missing.join(', ')}`,
    };
  }
  if (skipped.length > 0) {
    return {
      ok: true,
      name: 'required-packages',
      message: 'Design packages installed. WARNING: @pongpakbn/auth is missing (--allow-no-auth): local development only, not deployable until Workspace SSO is enabled',
    };
  }
  return {
    ok: true,
    name: 'required-packages',
    message: 'All required Workspace Login and Design packages are installed',
  };
}

export function runCheck({ dir = process.cwd(), manifest = 'public/wds-workspace.json', allowNoAuth = false } = {}) {
  const rootDir = path.resolve(dir);
  const pkgPath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    return {
      ok: false,
      checks: [{ ok: false, name: 'package-json', message: `Missing package.json in ${rootDir}` }],
    };
  }

  const pkg = readJsonFile(pkgPath);
  const checks = [
    checkLockstep(pkg),
    checkNoVendorTgz(rootDir, pkg),
    checkNoEmoji(rootDir),
    checkWorkspaceManifest(rootDir, manifest),
    checkRequiredPackages(pkg, { allowNoAuth }),
  ];

  return {
    ok: checks.every((c) => c.ok),
    checks,
  };
}
