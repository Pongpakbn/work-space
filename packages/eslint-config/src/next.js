import { base } from './base.js';
import { workspaceRulesPlugin } from './plugin.js';

// Next.js App Router flat config preset.
// Extends `base` with F/E-B/E boundary enforcement preventing client/UI code from
// importing `server-only`, server/ directories, or shared/db* modules.
export const next = [
  ...base,
  {
    name: '@pongpakbn/next-fe-be-boundary-ast',
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    plugins: {
      workspace: workspaceRulesPlugin,
    },
    rules: {
      'workspace/no-server-in-client': 'error',
    },
  },
  {
    name: '@pongpakbn/next-fe-be-boundary-imports',
    files: ['**/components/**/*.{js,jsx,ts,tsx}', '**/hooks/**/*.{js,jsx,ts,tsx}', '**/*.client.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'server-only',
              message: 'Client/UI code cannot import "server-only". Call a Server Action or /api/v1/ endpoint instead.',
            },
          ],
          patterns: [
            {
              group: ['**/server', '**/server/*', '**/server/**'],
              message: 'Client/UI code cannot import from server/ directories. Move data access behind a Server Action or /api/v1/ route.',
            },
            {
              group: ['**/shared/db', '**/shared/db/*', '**/shared/db.*', '@/shared/db', '@/shared/db/*'],
              message: 'Client/UI code cannot import database modules (shared/db*). Access data through server/service.ts or Server Actions.',
            },
          ],
        },
      ],
    },
  },
];

export default next;
