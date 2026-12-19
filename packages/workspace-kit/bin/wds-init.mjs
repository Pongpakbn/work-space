#!/usr/bin/env node
import { initProject } from '../src/init.mjs';
import { parseArgs } from '../src/shared.mjs';

const { flags } = parseArgs(process.argv.slice(2));

if (flags.help) {
  console.log(`Usage: wds-init [options]

Options:
  --dir <path>      Target project directory (default: current directory)
  --id <kebab-id>   Project kebab-case ID (default: my-workspace-app)
  --name <title>    Display name (default: title-cased --id)
  --origin <url>    Production origin, e.g. https://app.example.com
  --auth <mode>     sso (default): Workspace SSO. none: no sign-in, local development only
  --force           Overwrite existing files
  --help            Show this message`);
  process.exit(0);
}

try {
  const result = initProject({
    dir: typeof flags.dir === 'string' ? flags.dir : process.cwd(),
    id: typeof flags.id === 'string' ? flags.id : 'my-workspace-app',
    name: typeof flags.name === 'string' ? flags.name : undefined,
    origin: typeof flags.origin === 'string' ? flags.origin : undefined,
    force: flags.force === true,
    auth: typeof flags.auth === 'string' ? flags.auth : 'sso',
  });

  const created = result.results.filter((r) => r.status === 'created').length;
  const overwritten = result.results.filter((r) => r.status === 'overwritten').length;
  const skipped = result.results.filter((r) => r.status === 'skipped').length;

  console.log(`[OK] Initialized Workspace project "${result.name}" (${result.id}) in ${result.dir}`);
  console.log(`     created: ${created}, overwritten: ${overwritten}, skipped: ${skipped}`);
  console.log('     Next: run "wds-manifest" and "wds-check" to generate and verify public/wds-workspace.json.');
  if (result.auth === 'none') {
    console.log('     [WARN] --auth none: no sign-in. Local development only; do not deploy. wds-check runs with --allow-no-auth until SSO is enabled.');
  }
} catch (error) {
  console.error(`[FAIL] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
