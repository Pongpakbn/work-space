# @pongpakbn/eslint-config

Shared ESLint 9 flat config presets for Workspace applications and packages.

## Presets

- `base`: `@pongpakbn/eslint-plugin` (`wds.configs.recommended`), code naming conventions (`camelCase` / `PascalCase` / `UPPER_SNAKE_CASE`), and `workspace/filename-kebab-case`.
- `next`: extends `base` with F/E-B/E boundary enforcement (`workspace/no-server-in-client` + `no-restricted-imports`) preventing `'use client'` modules, `components/**`, `hooks/**`, and `*.client.*` files from importing `server-only`, `**/server/**`, or `**/shared/db*`.
- `library`: extends `base` with library hygiene (`no-console` warning except `warn`/`error`).

## Usage

```js
// eslint.config.mjs
import { next } from '@pongpakbn/eslint-config';

export default [...next];
```
