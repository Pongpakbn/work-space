#!/usr/bin/env node
import { syncRules } from '../src/sync-rules.mjs';
import { parseArgs } from '../src/shared.mjs';

const { flags } = parseArgs(process.argv.slice(2));

if (flags.help) {
  console.log(`Usage: wds-sync-rules [options]

Options:
  --dir <path>      Project directory (default: current directory)
  --check           Verify AGENTS.md and CLAUDE.md are up to date without writing
  --help            Show this message`);
  process.exit(0);
}

const result = syncRules({
  dir: typeof flags.dir === 'string' ? flags.dir : process.cwd(),
  check: flags.check === true,
});

if (!result.ok) {
  for (const item of result.drift) {
    console.error(`[FAIL] ${item.file}: ${item.reason} (run wds-sync-rules to update to v${result.version})`);
  }
  process.exit(1);
}

if (flags.check === true) {
  console.log(`[PASS] AGENTS.md and CLAUDE.md are up to date (v${result.version})`);
} else {
  console.log(`[OK] Synced ${result.written.join(', ')} (v${result.version})`);
}
