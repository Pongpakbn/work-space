import fs from 'node:fs';
import path from 'node:path';

export const FIXED_DESIGN_GROUP = Object.freeze([
  '@pongpakbn/tokens',
  '@pongpakbn/ui',
  '@pongpakbn/icons',
  '@pongpakbn/illustrations',
  '@pongpakbn/cat-avatars',
  '@pongpakbn/themes',
  '@pongpakbn/fonts',
]);

export const REQUIRED_RUNTIME_PACKAGES = Object.freeze([
  '@pongpakbn/tokens',
  '@pongpakbn/ui',
  '@pongpakbn/auth',
]);

export const REQUIRED_DEV_PACKAGES = Object.freeze([
  '@pongpakbn/eslint-plugin',
  '@pongpakbn/stylelint-config',
]);

export const EMOJI_PATTERN = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\u26A0)/u;

export const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'out',
  'coverage',
  '.turbo',
  'storybook-static',
]);

export const SOURCE_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.mjs',
  '.cjs',
  '.css',
  '.md',
  '.mdx',
]);

export const SECRET_PATTERNS = [
  { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'GitHub Token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/ },
  { name: 'GitHub Fine-Grained PAT', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: 'JWT Token', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { name: 'Private Key Block', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: 'Stripe Secret Key', re: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { name: 'Supabase Access Token', re: /\bsbp_[A-Za-z0-9]{20,}\b/ },
  { name: 'URL Embedded Credentials', re: /\b(?:https?|postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?):\/\/[^/\s:@]+:[^/\s@]+@/i },
];

export function parseArgs(argv) {
  const flags = {};
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    const eqIndex = arg.indexOf('=');
    if (eqIndex !== -1) {
      const key = arg.slice(2, eqIndex);
      flags[key] = arg.slice(eqIndex + 1);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      flags[key] = next;
      i++;
    } else {
      flags[key] = true;
    }
  }
  return { flags, positionals };
}

export function walkFiles(rootDir, predicate = () => true) {
  const results = [];
  if (!fs.existsSync(rootDir)) return results;

  function visit(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORE_DIRS.has(entry.name)) continue;
        visit(path.join(current, entry.name));
      } else if (entry.isFile()) {
        const full = path.join(current, entry.name);
        if (predicate(full, entry.name)) results.push(full);
      }
    }
  }

  visit(rootDir);
  return results;
}

export function scanEmojiViolations(dir) {
  const files = walkFiles(dir, (full) => SOURCE_EXTENSIONS.has(path.extname(full)));
  const violations = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!EMOJI_PATTERN.test(line)) continue;
      const prevLine = i > 0 ? lines[i - 1] : '';
      if (/wds-allow\b/.test(line) || /wds-allow\b/.test(prevLine)) continue;
      violations.push({
        file: path.relative(dir, file).replace(/\\/g, '/'),
        line: i + 1,
      });
    }
  }

  return { count: violations.length, violations };
}

export function countWdsAllows(dir) {
  const files = walkFiles(dir, (full) => SOURCE_EXTENSIONS.has(path.extname(full)));
  let count = 0;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const matches = content.match(/\bwds-allow\b/g);
    if (matches) count += matches.length;
  }
  return count;
}

export function scanTextForSecrets(text) {
  const hits = [];
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(text)) hits.push(name);
  }
  return hits;
}

export function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeFileSafe(filePath, content, { force = false } = {}) {
  const exists = fs.existsSync(filePath);
  if (exists && !force) {
    return { status: 'skipped', path: filePath };
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return { status: exists ? 'overwritten' : 'created', path: filePath };
}

export function normalizeSemver(spec) {
  if (typeof spec !== 'string') return null;
  const trimmed = spec.trim().replace(/^[~^=<>]+/, '');
  const match = trimmed.match(/^([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)$/);
  return match ? match[1] : null;
}

export function isValidKebabId(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);
}

export function isValidSiteUrl(value) {
  if (typeof value !== 'string') return false;
  return /^(https:\/\/|http:\/\/localhost(:[0-9]+)?\/?)/.test(value);
}
