# @pongpakbn/workspace-kit

Zero-dependency Node.js ESM CLI toolkit for scaffolding, manifesting, syncing rules, and verifying compliance in Workspace projects.

## Commands

- `wds-init`: scaffolds a standardized Next.js + Workspace SSO + WDS project layout (`--dir`, `--id`, `--name`, `--origin`, `--force`, `--auth sso|none`). `--auth none` scaffolds without sign-in (no `@pongpakbn/auth`, `proxy.ts`, auth route or registry entry; a fixed-user stub in `src/shared/auth.ts`) for local development only.
- `wds-manifest`: generates and validates `public/wds-workspace.json` from `package.json`, `wds-workspace.config.json`, and `.env.example`, including secret scanning and auto-detected `auth` and `compliance` blocks (`--dir`, `--out`, `--check`).
- `wds-check`: enforces `@pongpakbn/*` fixed-group lockstep, forbids `vendor/*.tgz` dependencies, scans for emoji violations, verifies `public/wds-workspace.json`, and checks required Workspace Login and Design packages (`--dir`, `--manifest`, `--json`, `--allow-no-auth`). Without `--allow-no-auth`, a project missing `@pongpakbn/auth` fails, which is the guard against deploying an app with no sign-in.
- `wds-sync-rules`: writes or verifies versioned `AGENTS.md` and `CLAUDE.md` engineering rules (`--dir`, `--check`).
