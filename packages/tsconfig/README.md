# @pongpakbn/tsconfig

Shared TypeScript configuration presets for Workspace applications and libraries.

## Presets

- `@pongpakbn/tsconfig/base.json`: strict compiler baseline (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `skipLibCheck`, `isolatedModules`, `esModuleInterop`).
- `@pongpakbn/tsconfig/nextjs.json`: Next.js App Router applications extending `base.json`.
- `@pongpakbn/tsconfig/library.json`: Publishable TypeScript libraries with declaration and source map emission.

## Usage

```json
{
  "extends": "@pongpakbn/tsconfig/nextjs.json",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```
