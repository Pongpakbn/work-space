# @pongpakbn/workspace-kit

## 0.3.0

### Minor Changes

- d583828: BREAKING: removed what no app used. `@pongpakbn/ui` no longer exports `Navigation` or `Stepper`; `@pongpakbn/tokens` no longer ships `./native/*` (JSON, Swift, Compose); `@pongpakbn/workspace-kit` no longer has `wds-init` or `initProject`, and `wds-check` now requires `@pongpakbn/eslint-plugin`. The source of `app-core`, `tsconfig`, `prettier-config` and `eslint-config` is removed; published versions stay installable.

## 0.2.0

### Minor Changes

- 75b3255: `wds-init --auth none` scaffolds a project without Workspace SSO for local development: no `@pongpakbn/auth`, `proxy.ts`, auth route, registry entry or `WDS_AUTH_*` variables, and `src/shared/auth.ts` becomes a fixed-user stub driven by `DEV_USER_ID` (it throws in production). The default stays `--auth sso`. `wds-check --allow-no-auth` lets such a project pass with a warning; plain `wds-check` still fails when `@pongpakbn/auth` is missing, so an app with no sign-in cannot be deployed by mistake.

  `wds-init` also pins the current package versions (`tokens`, `ui`, `icons`, `themes`, `fonts` 0.23.2, `auth` ^0.19.10, `eslint-plugin` ^0.3.0) instead of the 0.16.0 and 0.18.x it scaffolded before.

## 0.1.1

### Patch Changes

- 6e78499: Consolidate to a single ReUI-based design system (`default` brand with Zinc light/dark surfaces, neutral primary/interactive states, and violet/emerald/amber/red bordered-tint status badges), remove the `mono` brand, remove the sidebar left indicator bar, add Cmd/Ctrl+B sidebar toggle, add borderless light/dark Progress and UsageMeter tracks, and add ReUI Badge (`dot`, `outline`, `xs`, `shape`), Alert (`outline`), and Button (`xs`) variants.
