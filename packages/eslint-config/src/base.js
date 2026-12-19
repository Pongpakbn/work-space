import wds from '@pongpakbn/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import { workspaceRulesPlugin } from './plugin.js';

/**
 * Base ESLint 9 flat config preset for all Workspace JavaScript/TypeScript repositories.
 * Combines @pongpakbn/eslint-plugin with Workspace naming conventions and file hygiene.
 *
 * Naming conventions:
 *   - Variables, functions, parameters: camelCase (or PascalCase for components/classes)
 *   - Constants: UPPER_SNAKE_CASE or camelCase
 *   - Files: kebab-case (enforced via workspace/filename-kebab-case)
 *   - Database / wire payload keys: snake_case allowed at property boundary (properties: 'never')
 */
export const base = [
  {
    name: '@pongpakbn/ignores',
    ignores: ['**/node_modules/**', '**/.next/**', '**/dist/**', '**/coverage/**', '**/out/**'],
  },
  wds.configs.recommended,
  {
    // Without a TypeScript parser, ESLint cannot read type annotations in .ts/.tsx files.
    name: '@pongpakbn/typescript-parser',
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parser: tsParser,
    },
  },
  {
    name: '@pongpakbn/base-standards',
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    plugins: {
      workspace: workspaceRulesPlugin,
    },
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      camelcase: [
        'error',
        {
          properties: 'never',
          ignoreDestructuring: false,
          ignoreImports: false,
          ignoreGlobals: false,
        },
      ],
      'new-cap': [
        'error',
        {
          newIsCap: true,
          capIsNew: false,
        },
      ],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'workspace/filename-kebab-case': 'error',
    },
  },
];

export default base;
