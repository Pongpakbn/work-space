import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ProjectsPage, type ProjectsData } from './ProjectsPage';

// Sample data only (not the real registry): it exercises every drift state, the deprecated notice, a failed
// sync that keeps the last good copy, and the empty state. The real page is Workspace/Projects (MDX).
const current = { '@pongpakbn/ui': '0.5.0', '@pongpakbn/tokens': '0.5.0', '@pongpakbn/themes': '0.5.0', '@pongpakbn/icons': '0.5.0', '@pongpakbn/fonts': '0.5.0' };

const sample: ProjectsData = {
  current,
  projects: [
    {
      id: 'sample-ledger', status: 'active', name: 'Sample Ledger', description: 'A personal budgeting app.', icon: 'database', brand: 'mono',
      links: { app: 'https://ledger.example.dev/', storybook: 'https://ledger.example.dev/storybook/', repo: 'https://github.com/example/ledger' },
      pages: [{ id: 'overview', title: 'Overview', path: '/' }, { id: 'reports', title: 'Reports', path: '/reports' }],
      project: { summary: 'A personal budgeting app.' },
      designSystem: {
        overall: 'current',
        packages: { '@pongpakbn/ui': { installed: '0.5.0', current: '0.5.0', state: 'current' }, '@pongpakbn/tokens': { installed: '0.5.0', current: '0.5.0', state: 'current' } },
      },
      builtAt: '2026-11-23T10:00:00Z', commit: 'a1b2c3d4e5', lastSuccessAt: '2026-11-23T10:05:00Z', lastError: null,
    },
    {
      id: 'sample-reader', status: 'deprecated', name: 'Sample Reader', description: 'A language reading app that is being retired.', icon: 'languages', brand: 'default',
      links: { app: 'https://reader.example.dev/' },
      pages: [],
      project: null,
      designSystem: {
        overall: 'outdated',
        packages: { '@pongpakbn/ui': { installed: '0.1.0', current: '0.5.0', state: 'behind' }, '@pongpakbn/tokens': { installed: '0.0.9', current: '1.0.0', state: 'outdated' }, '@pongpakbn/forms': { installed: '2.0.0', current: null, state: 'unknown' } },
      },
      builtAt: '2026-10-01T08:00:00Z', commit: null, lastSuccessAt: '2026-10-01T08:05:00Z', lastError: 'HTTP 503',
    },
  ],
};

const meta = {
  title: 'Workspace/Projects page (sample data)',
  component: ProjectsPage,
  parameters: { layout: 'padded' },
  tags: ['no-visual'],
} satisfies Meta<typeof ProjectsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithProjects: Story = {
  args: { data: sample },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('project-sample-ledger')).toBeInTheDocument();
    await expect(canvas.getByText('Deprecated')).toBeInTheDocument();
    await expect(canvas.getByText(/Latest sync failed/)).toBeInTheDocument();
    await expect(canvas.getAllByText('Design system: Outdated')).toHaveLength(1);
  },
};

export const Empty: Story = {
  args: { data: { current, projects: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No projects yet')).toBeInTheDocument();
  },
};
