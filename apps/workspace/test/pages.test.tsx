import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ProjectDetail } from '@/components/project-detail';
import { ProjectsOverview } from '@/components/projects-overview';
import { projectHref } from '@/components/parts';
import { findProject, projectsData } from '@/lib/projects';
import { bare, current, full, sample } from './fixtures';

// color-contrast needs real layout and colors: it is enforced at the token level (tools/token-lint) and in the browser.
async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  const message = results.violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.html).join('\n  ')}`).join('\n');
  if (results.violations.length) throw new Error(`axe found ${results.violations.length} violation(s):\n${message}`);
}

describe('ProjectsOverview', () => {
  it('shows a card per project with its drift badge, a details link only when it has a project block, and the sync error', async () => {
    const { container } = render(<ProjectsOverview data={sample} />);
    const ledger = screen.getByTestId('project-sample-ledger');
    expect(within(ledger).getByText('Design system: Behind')).toBeInTheDocument();
    // next/link adds the trailing slash itself when the app config says trailingSlash, which a unit test has no config for.
    expect(within(ledger).getByRole('link', { name: 'Project details' }).getAttribute('href')).toMatch(/^\/projects\/sample-ledger\/?$/);
    const reader = screen.getByTestId('project-sample-reader');
    expect(within(reader).getByText('Deprecated')).toBeInTheDocument();
    expect(within(reader).getByText('Design system: Outdated')).toBeInTheDocument();
    expect(within(reader).queryByRole('link', { name: 'Project details' })).not.toBeInTheDocument();
    expect(within(reader).getByText(/Latest sync failed, showing the last good copy: HTTP 503/)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows an empty state when nothing is registered yet', () => {
    render(<ProjectsOverview data={{ current, projects: [] }} />);
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
  });
});

describe('ProjectDetail', () => {
  it('shows every section a maintainer needs, names only for env vars, and links docs to the repository', async () => {
    const { container } = render(<ProjectDetail project={full} />);
    expect(screen.getByRole('heading', { name: 'Sample Ledger' })).toBeInTheDocument();
    for (const name of ['Know before you touch it', 'Getting started', 'Commands', 'Stack', 'Environments', 'Environment variables', 'Docs in the repository', 'Pages', 'Design system']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getByText('Migrations')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(8);
    expect(screen.getByText('DATABASE_URL')).toBeInTheDocument();
    expect(screen.getByText('Names only, from .env.example. Values are never published here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /README\.md/ })).toHaveAttribute('href', 'https://github.com/example/ledger/blob/HEAD/README.md');
    expect(screen.queryByRole('link', { name: /DEPLOY\.md/ })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('says so when the project has no project block yet', async () => {
    const { container } = render(<ProjectDetail project={bare} />);
    expect(screen.getByText('No project information yet')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Getting started' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('explains a missing project instead of crashing', () => {
    render(<ProjectDetail project={undefined} />);
    expect(screen.getByText('Project not found in the registry data')).toBeInTheDocument();
  });
});

describe('registry data', () => {
  it('every project in the generated data has a page and a looked-up entry', () => {
    for (const project of projectsData.projects) {
      expect(findProject(project.id)).toBe(project);
      expect(projectHref(project.id)).toBe(`/projects/${project.id}/`);
    }
    expect(findProject('does-not-exist')).toBeUndefined();
  });
});
