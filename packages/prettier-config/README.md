# @pongpakbn/prettier-config

Shared Prettier formatting configuration for Workspace projects.

## Defaults

- `semi`: `true`
- `singleQuote`: `true`
- `trailingComma`: `'all'`
- `printWidth`: `100`
- `tabWidth`: `2`
- `endOfLine`: `'lf'`
- `prettier-plugin-tailwindcss`: automatically enabled when installed in the consuming project, sorting class names inside `cn`, `clsx`, `cva`, `tv`, and `twMerge`.

## Usage

In `package.json`:

```json
{
  "prettier": "@pongpakbn/prettier-config"
}
```

Or in `prettier.config.mjs`:

```js
import { createConfig } from '@pongpakbn/prettier-config';

export default createConfig({ tailwind: true });
```
