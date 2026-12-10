#!/usr/bin/env node
import { runCheck } from '../src/check.mjs';
import { parseArgs } from '../src/shared.mjs';

const { flags } = parseArgs(process.argv.slice(2));

if (flags.help) {
  console.log(`Usage: wds-check [options]

Options:
  --dir <path>        Project directory (default: current directory)
  --manifest <path>   Manifest path relative to --dir (default: public/wds-workspace.json)
  --json              Emit machine-readable JSON report
  --help              Show this message`);
  process.exit(0);
}

const report = runCheck({
  dir: typeof flags.dir === 'string' ? flags.dir : process.cwd(),
  manifest: typeof flags.manifest === 'string' ? flags.manifest : 'public/wds-workspace.json',
});

if (flags.json === true) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const check of report.checks) {
    console.log(`[${check.ok ? 'PASS' : 'FAIL'}] ${check.name}: ${check.message}`);
  }
}

process.exit(report.ok ? 0 : 1);
