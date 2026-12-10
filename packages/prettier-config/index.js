// @pongpakbn/prettier-config — standard code formatting across Workspace projects.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function hasOptionalPackage(name) {
  try {
    require.resolve(name);
    return true;
  } catch {
    return false;
  }
}

export const baseConfig = Object.freeze({
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 100,
  tabWidth: 2,
  endOfLine: 'lf',
});

export const TAILWIND_FUNCTIONS = Object.freeze(['cn', 'clsx', 'cva', 'tv', 'twMerge']);

/**
 * Create a Prettier configuration extending the Workspace defaults.
 * Automatically wires `prettier-plugin-tailwindcss` when installed or explicitly requested.
 */
export function createConfig(options = {}) {
  const { tailwind = 'auto', plugins = [], ...overrides } = options;
  const useTailwind = tailwind === true || (tailwind === 'auto' && hasOptionalPackage('prettier-plugin-tailwindcss'));
  const mergedPlugins = [...plugins];
  if (useTailwind && !mergedPlugins.includes('prettier-plugin-tailwindcss')) {
    mergedPlugins.push('prettier-plugin-tailwindcss');
  }

  return {
    ...baseConfig,
    ...(useTailwind ? { tailwindFunctions: [...TAILWIND_FUNCTIONS] } : {}),
    ...(mergedPlugins.length > 0 ? { plugins: mergedPlugins } : {}),
    ...overrides,
  };
}

const config = createConfig();

export default config;
