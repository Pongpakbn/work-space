/** The titles of a project page's sections. The page, its "On this page" menu and the search all derive anchors from them. */
export const SECTION: Record<'notes' | 'gettingStarted' | 'commands' | 'stack' | 'environments' | 'envVars' | 'docs' | 'pages' | 'designSystem', string> = {
  notes: 'Know before you touch it',
  gettingStarted: 'Getting started',
  commands: 'Commands',
  stack: 'Stack',
  environments: 'Environments',
  envVars: 'Environment variables',
  docs: 'Docs in the repository',
  pages: 'Pages',
  designSystem: 'Design system',
};

/** "Know before you touch it" becomes "know-before-you-touch-it". */
export const sectionId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
