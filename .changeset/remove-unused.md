---
"@pongpakbn/tokens": minor
"@pongpakbn/ui": minor
"@pongpakbn/workspace-kit": minor
---

BREAKING: removed what no app used. `@pongpakbn/ui` no longer exports `Navigation` or `Stepper`; `@pongpakbn/tokens` no longer ships `./native/*` (JSON, Swift, Compose); `@pongpakbn/workspace-kit` no longer has `wds-init` or `initProject`, and `wds-check` now requires `@pongpakbn/eslint-plugin`. The source of `app-core`, `tsconfig`, `prettier-config` and `eslint-config` is removed; published versions stay installable.
