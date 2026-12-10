import { base } from './base.js';
import { next } from './next.js';
import { library } from './library.js';
import { workspaceRulesPlugin } from './plugin.js';

export { base, next, library, workspaceRulesPlugin };

export const configs = {
  base,
  next,
  library,
};

export default {
  base,
  next,
  library,
  configs,
  plugin: workspaceRulesPlugin,
};
