import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  countWdsAllows,
  isValidKebabId,
  isValidSiteUrl,
  normalizeSemver,
  readJsonFile,
  scanEmojiViolations,
  scanTextForSecrets,
  walkFiles,
} from './shared.mjs';

const CUSTOM_AUTH_RE = /\.\s*auth\s*\.\s*(?:signInWithPassword|signUp|resetPasswordForEmail|signInWithOtp)\s*\(/;

function readGitCommit(dir) {
  try {
    const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : undefined;
  } catch {
    return undefined;
  }
}

function collectDesignSystemVersions(dir, pkg) {
  const versions = {};
  const declared = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
  };

  for (const [name, spec] of Object.entries(declared)) {
    if (!name.startsWith('@pongpakbn/')) continue;
    const installedPkgPath = path.join(dir, 'node_modules', ...name.split('/'), 'package.json');
    if (fs.existsSync(installedPkgPath)) {
      try {
        const installed = readJsonFile(installedPkgPath);
        if (typeof installed.version === 'string' && normalizeSemver(installed.version)) {
          versions[name] = installed.version;
          continue;
        }
      } catch {
        // fall through to declared version
      }
    }
    const normalized = normalizeSemver(spec);
    if (normalized) versions[name] = normalized;
  }

  return Object.fromEntries(Object.entries(versions).sort(([a], [b]) => a.localeCompare(b)));
}

function parseEnvExample(dir) {
  const envExamplePath = path.join(dir, '.env.example');
  if (!fs.existsSync(envExamplePath)) return [];
  const lines = fs.readFileSync(envExamplePath, 'utf8').split(/\r?\n/);
  const vars = [];
  const seen = new Set();
  let pendingComment = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      pendingComment = '';
      continue;
    }
    if (line.startsWith('#')) {
      pendingComment = line.replace(/^#+\s*/, '').trim();
      continue;
    }
    const match = line.match(/^([A-Z][A-Z0-9_]{0,63})\s*=/);
    if (match && !seen.has(match[1])) {
      seen.add(match[1]);
      vars.push(pendingComment ? { name: match[1], note: pendingComment.slice(0, 200) } : { name: match[1] });
    }
    pendingComment = '';
  }

  return vars.slice(0, 40);
}

function detectAuthBlock(dir, designSystem, pkg) {
  const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  if ('@pongpakbn/auth' in allDeps || '@pongpakbn/auth' in designSystem) {
    return {
      provider: 'workspace-sso',
      ...(designSystem['@pongpakbn/auth'] ? { packageVersion: designSystem['@pongpakbn/auth'] } : {}),
    };
  }

  const codeFiles = walkFiles(dir, (full) => /\.[cm]?[jt]sx?$/.test(full));
  for (const file of codeFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (CUSTOM_AUTH_RE.test(content)) {
      return { provider: 'custom' };
    }
  }

  return { provider: 'none' };
}

function detectStrictTheme(dir) {
  const candidates = [
    path.join(dir, 'src', 'app', 'globals.css'),
    path.join(dir, 'app', 'globals.css'),
  ];
  for (const cssPath of candidates) {
    if (!fs.existsSync(cssPath)) continue;
    const css = fs.readFileSync(cssPath, 'utf8');
    const usesCompat = /theme-compat\.css/.test(css);
    const usesStrictPreset = /@pongpakbn\/tokens\/(?:preset\/[a-z0-9-]+\.css|tailwind(?:\/theme\.css)?)/.test(css);
    return usesStrictPreset && !usesCompat;
  }
  return false;
}

export function validateManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return ['Manifest must be a JSON object'];
  }
  if (manifest.manifestVersion !== 1) errors.push('manifestVersion must be 1');
  if (!isValidKebabId(manifest.id)) errors.push('id must be kebab-case (^[a-z0-9][a-z0-9-]{0,63}$)');
  if (typeof manifest.name !== 'string' || manifest.name.trim().length === 0 || manifest.name.length > 60) {
    errors.push('name must be a non-empty string (max 60 chars)');
  }
  if (typeof manifest.icon !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(manifest.icon)) {
    errors.push('icon must be a kebab-case @pongpakbn/icons name');
  }
  if (!manifest.links || typeof manifest.links !== 'object' || !isValidSiteUrl(manifest.links.app)) {
    errors.push('links.app must be a valid https:// or http://localhost URL');
  }
  if (manifest.healthUrl !== undefined && !isValidSiteUrl(manifest.healthUrl)) {
    errors.push('healthUrl must be a valid https:// or http://localhost URL');
  }
  if (!manifest.designSystem || typeof manifest.designSystem !== 'object' || Array.isArray(manifest.designSystem)) {
    errors.push('designSystem must be an object');
  } else {
    for (const [k, v] of Object.entries(manifest.designSystem)) {
      if (!/^@pongpakbn\/[a-z0-9-]+$/.test(k)) errors.push(`invalid designSystem key: ${k}`);
      if (!normalizeSemver(v)) errors.push(`invalid semver for ${k}: ${v}`);
    }
  }
  if (typeof manifest.builtAt !== 'string' || Number.isNaN(Date.parse(manifest.builtAt))) {
    errors.push('builtAt must be a valid ISO-8601 date-time string');
  }

  const secretHits = scanTextForSecrets(JSON.stringify(manifest));
  for (const hit of secretHits) {
    errors.push(`Potential secret detected in manifest: ${hit}`);
  }

  return errors;
}

export function buildManifest({ dir = process.cwd(), builtAt = new Date().toISOString() } = {}) {
  const rootDir = path.resolve(dir);
  const pkgPath = path.join(rootDir, 'package.json');
  const cfgPath = path.join(rootDir, 'wds-workspace.config.json');

  if (!fs.existsSync(pkgPath)) {
    throw new Error(`Missing package.json in ${rootDir}`);
  }
  if (!fs.existsSync(cfgPath)) {
    throw new Error(`Missing wds-workspace.config.json in ${rootDir}`);
  }

  const pkg = readJsonFile(pkgPath);
  const cfg = readJsonFile(cfgPath);

  const designSystem = collectDesignSystemVersions(rootDir, pkg);
  const auth = detectAuthBlock(rootDir, designSystem, pkg);
  const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  const emojiScan = scanEmojiViolations(rootDir);
  const compliance = {
    eslintPlugin: Boolean(allDeps['@pongpakbn/eslint-plugin'] || allDeps['@pongpakbn/eslint-config']),
    stylelintConfig: Boolean(allDeps['@pongpakbn/stylelint-config']),
    strictTheme: detectStrictTheme(rootDir),
    wdsAllowCount: countWdsAllows(rootDir),
    emojiViolations: emojiScan.count,
  };

  const envVarsFromExample = parseEnvExample(rootDir);
  const projectBlock = cfg.project ? { ...cfg.project } : undefined;
  if (envVarsFromExample.length > 0) {
    if (projectBlock) {
      projectBlock.envVars = projectBlock.envVars ?? envVarsFromExample;
    } else {
      // Create project block only if envVars were discovered
    }
  }
  const finalProject =
    projectBlock ?? (envVarsFromExample.length > 0 ? { envVars: envVarsFromExample } : undefined);

  const commit = readGitCommit(rootDir);

  const manifest = {
    manifestVersion: 1,
    id: cfg.id,
    name: cfg.name,
    ...(cfg.description ? { description: cfg.description } : {}),
    icon: cfg.icon ?? 'box',
    ...(cfg.accent !== undefined ? { accent: cfg.accent } : {}),
    brand: cfg.brand ?? 'default',
    links: cfg.links,
    ...(cfg.healthUrl ? { healthUrl: cfg.healthUrl } : {}),
    designSystem,
    auth,
    compliance,
    ...(cfg.pages ? { pages: cfg.pages } : {}),
    ...(finalProject ? { project: finalProject } : {}),
    builtAt,
    ...(commit ? { commit } : {}),
  };

  const errors = validateManifest(manifest);
  return { manifest, errors };
}

function stripVolatileFields(manifest) {
  const { builtAt: _builtAt, commit: _commit, ...rest } = manifest;
  return rest;
}

export function runManifest({
  dir = process.cwd(),
  out = 'public/wds-workspace.json',
  check = false,
} = {}) {
  const rootDir = path.resolve(dir);
  const outPath = path.resolve(rootDir, out);
  const { manifest, errors } = buildManifest({ dir: rootDir });

  if (errors.length > 0) {
    return { ok: false, outPath, manifest, errors };
  }

  if (check) {
    if (!fs.existsSync(outPath)) {
      return {
        ok: false,
        outPath,
        manifest,
        errors: [`Manifest file not found at ${path.relative(rootDir, outPath)}. Run wds-manifest to generate it.`],
      };
    }

    let existing;
    try {
      existing = readJsonFile(outPath);
    } catch {
      return {
        ok: false,
        outPath,
        manifest,
        errors: [`Invalid JSON in ${path.relative(rootDir, outPath)}`],
      };
    }

    const existingErrors = validateManifest(existing);
    if (existingErrors.length > 0) {
      return { ok: false, outPath, manifest: existing, errors: existingErrors };
    }

    const expectedStable = JSON.stringify(stripVolatileFields(manifest));
    const actualStable = JSON.stringify(stripVolatileFields(existing));
    if (expectedStable !== actualStable) {
      return {
        ok: false,
        outPath,
        manifest,
        errors: [`Manifest at ${path.relative(rootDir, outPath)} is out of date. Re-run wds-manifest.`],
      };
    }

    return { ok: true, outPath, manifest: existing, errors: [] };
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return { ok: true, outPath, manifest, errors: [] };
}
