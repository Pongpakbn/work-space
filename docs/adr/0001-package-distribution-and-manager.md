# ADR-0001: Package Distribution and Package Manager

- **Status:** Accepted
- **Date:** 2026-12-10
- **Context:** Central Workspace Platform (`@pongpakbn/*` packages consumed by multiple independent project repositories)

## Context

All Workspace projects consume shared packages (`@pongpakbn/tokens`, `ui`, `themes`, `icons`, `illustrations`, `cat-avatars`, `fonts`, `auth`, `workspace-kit`, `eslint-plugin`, `stylelint-config`).

Today:
- Packages are published privately to GitHub Packages under the personal user scope `@pongpakbn`.
- Core runtime packages are versioned together via a Changesets `fixed` group in `work-space`.
- Because GitHub Packages under a personal account scopes Actions access per package (not per scope), onboarding a new repository requires granting **Manage Actions access (Read)** on every `@pongpakbn/*` package individually, plus setting `NPM_RC` in Vercel.
- Earlier projects (`riphsa`, `vaultessed`) temporarily worked around this with `file:vendor/*.tgz`, which silently disabled Dependabot updates and caused multi-minor version drift.

## Decision

1. **Keep npm 11 workspaces (pinned via `.mise.toml` and `packageManager`) and GitHub Packages (`https://npm.pkg.github.com`)** as the single distribution channel for `@pongpakbn/*`.
2. **Forbid vendored tarballs (`file:vendor/*.tgz`)** in registered projects. All `@pongpakbn/*` runtime packages must be pinned to exact, lockstep versions from GitHub Packages (enforced by `.github/workflows/reusable-project-ci.yml`).
3. **Automate onboarding access now** via `tools/registry/grant-access.mjs` and `tools/registry/onboard.mjs` so adding a repository is repeatable and auditable.
4. **Migration path to eliminate per-package clicking:** When the Workspace grows beyond a single personal maintainer or adds a fourth active project, migrate the packages to a dedicated GitHub Organization (enabling org-wide Actions access and Internal package visibility) or publish non-sensitive design-system packages (`tokens`, `ui`, `icons`, `fonts`, `themes`, `eslint-plugin`, `stylelint-config`) with public read access while keeping auth/internal tooling private.

## Consequences

- **Positive:** Single registry, automatic Dependabot `design-system` grouped PRs, verified exact lockstep versions, zero third-party registry bills.
- **Negative:** Personal-account GitHub Packages still requires per-package Actions access until org migration or public read access is adopted, and Vercel requires an `NPM_RC` secret containing a `read:packages` token.
- **Mitigation:** `tools/registry/onboard.mjs` prints the exact `NPM_RC` configuration and invokes `grant-access.mjs` automatically; `reusable-project-ci.yml` catches missing package access and version drift on the first PR.
