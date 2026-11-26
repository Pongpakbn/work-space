// The search index, built from the registry data on the client. The search dialog loads this module on its own, so the
// index ships once as a cached script chunk instead of inside every page's payload (it would otherwise ride along
// with the root layout on each navigation).
import { projectsData } from './projects';
import { buildIndex } from './search';

export const searchIndex = buildIndex(projectsData);
