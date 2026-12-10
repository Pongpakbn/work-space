#!/usr/bin/env node
import { runManifest } from '../src/manifest.mjs';
import { parseArgs } from '../src/shared.mjs';

const { flags } = parseArgs(process.argv.slice(2));

if (flags.help) {
  console.log(`Usage: wds-manifest [options]

Options:
  --dir <path>      Project directory (default: current directory)
  --out <path>      Manifest output path relative to --dir (default: public/wds-workspace.json)
  --check           Validate existing manifest without writing
  --help            Show this message`);
  process.exit(0);
}

try {
  const result = runManifest({
    dir: typeof flags.dir === 'string' ? flags.dir : process.cwd(),
    out: typeof flags.out === 'string' ? flags.out : 'public/wds-workspace.json',
    check: flags.check === true,
  });

  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`[FAIL] ${err}`);
    }
    process.exit(1);
  }

  console.log(
    flags.check
      ? `[PASS] Manifest verified: ${result.outPath}`
      : `[OK] Generated manifest: ${result.outPath}`,
  );
} catch (error) {
  console.error(`[FAIL] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
