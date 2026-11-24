import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ProjectDetail } from './ProjectDetail';
import type { ProjectEntry } from './types';

// Sample data only (not the real registry). The real pages are generated per project under Workspace/Projects.
const base: ProjectEntry = {
  id: 'sample-ledger', status: 'active', name: 'Sample Ledger', description: 'A personal budgeting app.', icon: 'database', brand: 'mono',
  links: { app: 'https://ledger.example.dev/', repo: 'https://github.com/example/ledger' },
  pages: [{ id: 'overview', title: 'Overview', path: '/' }, { id: 'reports', title: 'Reports', path: '/reports' }],
  project: {
    summary: 'Personal budgeting: expenses, income, bills and savings goals, with statement import.',
    stack: [{ name: 'next', version: '16.3.6' }, { name: 'react', version: '19.2.8' }, { name: 'tailwindcss', version: '^4' }],
    commands: [{ name: 'dev', command: 'next dev' }, { name: 'build', command: 'next build' }, { name: 'test', command: 'vitest run' }],
    gettingStarted: ['Clone the repository and use Node 22.', 'Run npm ci.', 'Copy .env.example to .env.local and fill in the values.', 'Run npm run dev.'],
    environments: [{ name: 'Production', host: 'Vercel', url: 'https://ledger.example.dev/' }, { name: 'Database', host: 'Supabase', notes: 'Migrations are applied by hand in the SQL editor.' }],
    envVars: [{ name: 'DATABASE_URL', note: 'Connection string for the database' }, { name: 'APP_TIMEZONE' }],
    notes: [{ title: 'Migrations', text: 'There is no CLI migration history. Never re-run the first migrations, they drop tables.' }],
    docs: [{ title: 'README.md', path: 'README.md', url: 'https://github.com/example/ledger/blob/HEAD/README.md' }, { title: 'DEPLOY.md', path: 'DEPLOY.md', url: null }],
  },
  designSystem: { overall: 'behind', packages: { '@pongpakbn/ui': { installed: '0.4.0', current: '0.5.0', state: 'behind' } } },
  builtAt: '2026-11-23T10:00:00Z', commit: 'a1b2c3d4e5', lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null,
};

const meta = {
  title: 'Workspace/Project detail (sample data)',
  component: ProjectDetail,
  parameters: { layout: 'padded' },
  tags: ['no-visual'],
} satisfies Meta<typeof ProjectDetail>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {
  args: { project: base },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Know before you touch it' })).toBeInTheDocument();
    await expect(canvas.getByText('Migrations')).toBeInTheDocument();
    await expect(canvas.getByRole('heading', { name: 'Getting started' })).toBeInTheDocument();
    await expect(canvas.getAllByRole('listitem').length).toBeGreaterThan(5);
    await expect(canvas.getByText('DATABASE_URL')).toBeInTheDocument();
    await expect(canvas.getByText('Names only, from .env.example. Values are never published here.')).toBeInTheDocument();
  },
};

export const NoProjectInfoYet: Story = {
  args: { project: { ...base, project: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No project information yet')).toBeInTheDocument();
  },
};

export const NotFound: Story = {
  args: { project: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Project not found in the registry data')).toBeInTheDocument();
  },
};
