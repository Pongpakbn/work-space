#!/usr/bin/env node
// Prints the registry files that changed in a way worth committing, one path per line (nothing when none did).
// Used by .github/workflows/registry-sync.yml after `registry:sync`: a sync always rewrites the check time and
// response time, so a plain `git diff` would commit every night. A changed manifest, error, reachability or HTTP
// status counts; timing alone does not. Compares the working copy with HEAD.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { ROOT, REGISTRY, withoutTiming } from './lib.mjs';

const files = [
  ...fs.readdirSync(path.join(REGISTRY, 'snapshot')).filter((f) => f.endsWith('.json')).map((f) => `registry/snapshot/${f}`),
  'apps/workspace/data/projects.generated.json',
];

const atHead = (file) => {
  try {
    return JSON.parse(execFileSync('git', ['show', `HEAD:${file}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return null; // new file
  }
};

for (const file of files) {
  const now = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const before = atHead(file);
  if (!before || !isDeepStrictEqual(withoutTiming(before), withoutTiming(now))) console.log(file);
}
