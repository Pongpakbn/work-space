import { base } from './base.js';

/**
 * Library flat config preset for reusable @pongpakbn/* packages.
 * Extends `base` with stricter console hygiene for published libraries.
 */
export const library = [
  ...base,
  {
    name: '@pongpakbn/library-standards',
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
];

export default library;
