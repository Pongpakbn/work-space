import { createRequire } from 'node:module';
import filenameKebabCase from './rules/filename-kebab-case.js';
import noServerInClient from './rules/no-server-in-client.js';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

export const workspaceRulesPlugin = {
  meta: {
    name: `${pkg.name}/rules`,
    version: pkg.version,
  },
  rules: {
    'filename-kebab-case': filenameKebabCase,
    'no-server-in-client': noServerInClient,
  },
};
