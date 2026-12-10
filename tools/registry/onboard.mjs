#!/usr/bin/env node
// One-command Workspace project onboarding CLI.
// Automates:
//   1. Registering a confidential OAuth 2.1 client in Supabase Auth Admin API (or dry-run preview)
//   2. Granting GitHub Packages Actions Read access across @pongpakbn/*
//   3. Generating registry/projects/<id>.json (never writing clientSecret to git)
//   4. Printing the exact Vercel env vars and child-repo setup steps
//
// Usage:
//   node tools/registry/onboard.mjs --id my-app --url https://my-app.vercel.app --repo https://github.com/Pongpakbn/my-app [--dry-run]
//   Options: --access open|members  --status proposed|active  --client-id <existing>  --skip-supabase  --skip-packages  --dry-run
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { REGISTRY, createValidators } from './lib.mjs';
import { buildGrantCommands, listPublishedPackageNames } from './grant-access.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const flag = (n) => argv.includes(`--${n}`);
  const opt = (n, fallback = '') => (flag(n) ? argv[argv.indexOf(`--${n}`) + 1] ?? '' : fallback);
  return {
    help: flag('help') || flag('h'),
    dryRun: flag('dry-run'),
    skipSupabase: flag('skip-supabase'),
    skipPackages: flag('skip-packages'),
    id: opt('id'),
    url: opt('url').replace(/\/+$/, ''),
    repo: opt('repo').replace(/\/+$/, ''),
    status: opt('status', 'proposed'),
    access: opt('access', 'open'),
    clientId: opt('client-id'),
    owner: opt('owner', 'Pongpakbn'),
    hubUrl: opt('hub-url', 'https://wds-workspace.vercel.app').replace(/\/+$/, ''),
  };
}

export function buildRegistration({ id, url, repo, status = 'proposed', clientId, registeredAt = new Date().toISOString().slice(0, 10) }) {
  const origin = new URL(url).origin;
  return {
    $schema: '../schema/registration.schema.json',
    id,
    status,
    manifestUrl: `${origin}/wds-workspace.json`,
    repo,
    registeredAt,
    auth: {
      clientId,
      redirectUris: [`${origin}/auth/callback`],
      returnOrigins: [origin],
    },
  };
}

async function createSupabaseOAuthClient({ id, origin, dryRun }) {
  const issuer = (process.env.SUPABASE_URL || process.env.WDS_AUTH_ISSUER_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const payload = {
    client_name: `Workspace - ${id}`,
    redirect_uris: [`${origin}/auth/callback`],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'client_secret_post',
  };

  if (dryRun) {
    console.log('\n[1/4] Supabase OAuth client (dry-run)');
    console.log(`  POST ${issuer || 'https://<project-ref>.supabase.co'}/auth/v1/admin/oauth/clients`);
    console.log(`  body: ${JSON.stringify(payload)}`);
    return { clientId: `<supabase-oauth-client-id-for-${id}>`, clientSecret: '<returned-once-by-supabase>' };
  }

  if (!issuer || !serviceKey) {
    throw new Error('SUPABASE_URL (or WDS_AUTH_ISSUER_URL) and SUPABASE_SERVICE_ROLE_KEY are required unless --skip-supabase or --dry-run is set.');
  }

  const res = await fetch(`${issuer}/auth/v1/admin/oauth/clients`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase OAuth client creation failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const clientId = data.client_id ?? data.id;
  const clientSecret = data.client_secret ?? '<copy-from-supabase-dashboard>';
  if (!clientId) throw new Error('Supabase response did not include client_id.');
  return { clientId, clientSecret };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.id || !opts.url || !opts.repo) {
    console.log(
      'Usage: node tools/registry/onboard.mjs --id <kebab-id> --url <https://app.example.dev> --repo <https://github.com/Owner/repo> [--status proposed|active] [--access open|members] [--client-id <id>] [--skip-supabase] [--skip-packages] [--dry-run]',
    );
    process.exit(opts.help ? 0 : 1);
  }
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(opts.id)) {
    console.error(`error  --id must be kebab-case: ${opts.id}`);
    process.exit(1);
  }
  if (!opts.url.startsWith('https://')) {
    console.error(`error  --url must use https://: ${opts.url}`);
    process.exit(1);
  }
  if (!opts.repo.startsWith('https://')) {
    console.error(`error  --repo must use https://: ${opts.repo}`);
    process.exit(1);
  }
  if (!['proposed', 'active'].includes(opts.status)) {
    console.error(`error  --status must be proposed or active: ${opts.status}`);
    process.exit(1);
  }
  if (!['open', 'members'].includes(opts.access)) {
    console.error(`error  --access must be open or members: ${opts.access}`);
    process.exit(1);
  }

  const origin = new URL(opts.url).origin;
  const repoSlug = new URL(opts.repo).pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '');

  // 1. Supabase OAuth client
  let clientId = opts.clientId;
  let clientSecret = '<set-in-vercel-never-in-git>';
  if (!clientId) {
    if (opts.skipSupabase) {
      clientId = `<replace-with-supabase-client-id-for-${opts.id}>`;
      console.log('\n[1/4] Supabase OAuth client: skipped (--skip-supabase)');
    } else {
      const created = await createSupabaseOAuthClient({ id: opts.id, origin, dryRun: opts.dryRun });
      clientId = created.clientId;
      clientSecret = created.clientSecret;
      if (!opts.dryRun) console.log(`\n[1/4] Created Supabase OAuth client: ${clientId}`);
    }
  } else {
    console.log(`\n[1/4] Reusing provided OAuth clientId: ${clientId}`);
  }

  // 2. GitHub Packages Actions access
  console.log('\n[2/4] GitHub Packages Actions access');
  const packages = listPublishedPackageNames();
  if (opts.skipPackages) {
    console.log('  skipped (--skip-packages)');
  } else if (opts.dryRun) {
    for (const cmd of buildGrantCommands({ owner: opts.owner, repo: repoSlug, packages })) {
      console.log(`  [dry-run] gh ${cmd.apiArgs.join(' ')}`);
    }
  } else {
    execFileSync(process.execPath, [path.join(here, 'grant-access.mjs'), '--repo', repoSlug, '--owner', opts.owner], { stdio: 'inherit' });
  }

  // 3. Registration file
  const registration = buildRegistration({ id: opts.id, url: origin, repo: opts.repo, status: opts.status, clientId });
  const validators = createValidators();
  const regErrors = validators.registration(registration);
  if (regErrors.length) {
    console.error(`error  generated registration failed schema check: ${regErrors.join('; ')}`);
    process.exit(1);
  }
  const regFile = path.join(REGISTRY, 'projects', `${opts.id}.json`);
  console.log(`\n[3/4] Registration file: registry/projects/${opts.id}.json`);
  if (opts.dryRun) {
    console.log(JSON.stringify(registration, null, 2));
  } else {
    if (fs.existsSync(regFile)) {
      console.error(`error  ${regFile} already exists; refusing to overwrite.`);
      process.exit(1);
    }
    fs.writeFileSync(regFile, `${JSON.stringify(registration, null, 2)}\n`);
    console.log(`  wrote ${regFile}`);
  }

  // 4. Vercel env vars & next steps
  const issuerEnv = (process.env.SUPABASE_URL || process.env.WDS_AUTH_ISSUER_URL || 'https://<project-ref>.supabase.co').replace(/\/+$/, '');
  console.log('\n[4/4] Child project Vercel environment variables (Production & Preview):');
  console.log(`  WDS_AUTH_APP_URL=${origin}`);
  console.log(`  WDS_AUTH_HUB_URL=${opts.hubUrl}`);
  console.log(`  WDS_AUTH_ISSUER_URL=${issuerEnv}`);
  console.log(`  WDS_AUTH_CLIENT_ID=${clientId}`);
  console.log(`  WDS_AUTH_CLIENT_SECRET=${clientSecret}`);
  if (opts.access === 'members') {
    console.log('  WDS_AUTH_ALLOWED_USER_IDS=<comma-separated-supabase-user-uuids>');
  }
  console.log('  NPM_RC=<full .npmrc with @pongpakbn:registry and read:packages token>');
  console.log('\nNext steps:');
  console.log(`  1. In ${repoSlug}: run npx @pongpakbn/workspace-kit init --id ${opts.id}`);
  console.log('  2. Deploy the project so /wds-workspace.json is publicly reachable (HTTP 200, no auth redirect).');
  console.log(`  3. In work-space: run npm run registry:check -- --only-changed and open a PR for registry/projects/${opts.id}.json.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`error  ${err.message}`);
    process.exit(1);
  });
}
