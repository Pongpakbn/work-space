import type { ProjectEntry, ProjectsData } from '@/lib/types';

// Sample data only (not the real registry): it exercises every drift state, a deprecated project, a failed sync that
// keeps the last good copy, a project without a project block, and every section of the detail page.
export const current = { '@pongpakbn/ui': '0.5.0', '@pongpakbn/tokens': '0.5.0', '@pongpakbn/themes': '0.5.0', '@pongpakbn/icons': '0.5.0' };

export const full: ProjectEntry = {
  id: 'sample-ledger', status: 'active', name: 'Sample Ledger', description: 'A personal budgeting app.', icon: 'database', accent: 2, brand: 'mono',
  links: { app: 'https://ledger.example.dev/', repo: 'https://github.com/example/ledger' },
  pages: [{ id: 'overview', title: 'Overview', path: '/' }, { id: 'reports', title: 'Reports', path: '/reports' }],
  project: {
    lang: 'en-GB',
    summary: 'Personal budgeting: expenses, income, bills and savings goals, with statement import.',
    stack: [{ name: 'next', version: '16.3.6' }, { name: 'react', version: '19.2.8' }],
    commands: [{ name: 'dev', command: 'next dev' }, { name: 'build', command: 'next build' }],
    gettingStarted: ['Clone the repository and use Node 22.', 'Run npm ci.', 'Copy .env.example to .env.local.', 'Run npm run dev.'],
    environments: [{ name: 'Production', host: 'Vercel', url: 'https://ledger.example.dev/' }, { name: 'Database', host: 'Supabase', notes: 'Migrations are applied by hand.' }],
    envVars: [{ name: 'DATABASE_URL', note: 'Connection string for the database' }, { name: 'APP_TIMEZONE' }],
    notes: [
      { title: 'Migrations', level: 'warning', text: 'There is no CLI migration history. Never re-run the first migrations, they drop tables.' },
      { title: 'Lockfile', level: 'info', text: 'Generate package-lock.json with npm 10.' },
      { title: 'Unmarked note', text: 'A note without a level is treated as good to know.' },
    ],
    docs: [{ title: 'README.md', path: 'README.md', url: 'https://github.com/example/ledger/blob/HEAD/README.md' }, { title: 'DEPLOY.md', path: 'DEPLOY.md', url: null }],
  },
  designSystem: { overall: 'behind', packages: { '@pongpakbn/ui': { installed: '0.4.0', current: '0.5.0', state: 'behind' } } },
  builtAt: '2026-11-23T10:00:00Z', commit: 'a1b2c3d4e5', lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null,
  health: { at: '2026-11-23T10:05:00Z', reachable: true, status: 200, ms: 184 },
};

export const bare: ProjectEntry = {
  id: 'sample-reader', status: 'deprecated', name: 'Sample Reader', description: 'A reading app that is being retired.', icon: 'languages', accent: null, brand: 'default',
  links: { app: 'https://reader.example.dev/' },
  pages: [],
  project: null,
  designSystem: {
    overall: 'outdated',
    packages: {
      '@pongpakbn/ui': { installed: '0.1.0', current: '0.5.0', state: 'behind' },
      '@pongpakbn/tokens': { installed: '0.0.9', current: '1.0.0', state: 'outdated' },
      '@pongpakbn/forms': { installed: '2.0.0', current: null, state: 'unknown' },
    },
  },
  builtAt: '2026-10-01T08:00:00Z', commit: null, lastSuccessAt: '2026-10-01T08:05:00Z', lastError: 'HTTP 503',
  health: { at: '2026-11-23T10:05:00Z', reachable: false, status: 503, ms: 90 },
};

/** A project that joined before adopting the design system: no @pongpakbn/* package at all. */
export const notAdopted: ProjectEntry = {
  ...full,
  id: 'sample-timer', name: 'Sample Timer', description: 'A focus timer not on the design system yet.', icon: 'clock',
  designSystem: { overall: 'none', packages: {} },
};

export const sample: ProjectsData = { current, projects: [full, bare] };
