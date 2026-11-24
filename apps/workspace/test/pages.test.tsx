import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectDetail, sectionId } from '@/components/project-detail';
import { ProjectsHome } from '@/components/projects-home';
import { projectHref } from '@/components/parts';
import { findProject, projectsData } from '@/lib/projects';
import { bare, current, full, sample } from './fixtures';

// color-contrast needs real layout and colors: it is enforced at the token level (tools/token-lint) and in the browser.
async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  const message = results.violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.html).join('\n  ')}`).join('\n');
  if (results.violations.length) throw new Error(`axe found ${results.violations.length} violation(s):\n${message}`);
}

describe('ProjectsHome', () => {
  it('counts projects by design-system state', () => {
    render(<ProjectsHome data={sample} />);
    const totals = screen.getAllByRole('term').map((t) => [t.textContent, t.nextElementSibling?.textContent]);
    expect(totals).toEqual([['Projects', '2'], ['Current', '0'], ['Behind', '1'], ['Outdated', '1']]);
  });

  it('shows a tile per project with its drift badge, the sync error and a link to its page', async () => {
    const { container } = render(<ProjectsHome data={sample} />);
    const ledger = screen.getByTestId('project-sample-ledger');
    expect(within(ledger).getByText('Design system: Behind')).toBeInTheDocument();
    expect(within(ledger).getByText('next 16.3.6')).toBeInTheDocument();
    // next/link adds the trailing slash itself when the app config says trailingSlash, which a unit test has no config for.
    expect(within(ledger).getByRole('link', { name: 'Sample Ledger' }).getAttribute('href')).toMatch(/^\/projects\/sample-ledger\/?$/);
    const reader = screen.getByTestId('project-sample-reader');
    expect(within(reader).getByText('Deprecated')).toBeInTheDocument();
    expect(within(reader).getByText('Design system: Outdated')).toBeInTheDocument();
    expect(within(reader).getByText('No project information yet.', { exact: false })).toBeInTheDocument();
    expect(within(reader).getByText(/Latest sync failed, showing the last good copy: HTTP 503/)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('switches to a dense list with one row per project', async () => {
    const { container } = render(<ProjectsHome data={sample} />);
    await userEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(screen.getByRole('table', { name: 'Projects in the Workspace' })).toBeInTheDocument();
    const row = screen.getByTestId('row-sample-ledger');
    expect(within(row).getByText('Behind')).toBeInTheDocument();
    expect(within(row).getByText('16.3.6')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Sample Ledger' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows an empty state when nothing is registered yet', () => {
    render(<ProjectsHome data={{ current, projects: [] }} />);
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
    expect(screen.getByText('DATABASE_URL')).toBeInTheDocument();
    expect(screen.getByText('Names only, from .env.example. Values are never published here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /README\.md/ })).toHaveAttribute('href', 'https://github.com/example/ledger/blob/HEAD/README.md');
    expect(screen.queryByRole('link', { name: /DEPLOY\.md/ })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('marks the project-authored prose with its language and leaves the site chrome alone', () => {
    const { container } = render(<ProjectDetail project={full} />);
    const marked = [...container.querySelectorAll('[lang]')];
    expect(marked.length).toBeGreaterThan(4);
    for (const el of marked) expect(el.getAttribute('lang')).toBe('en-GB');
    expect(screen.getByRole('heading', { name: 'Getting started' }).closest('[lang]')).toBeNull();
    expect(screen.getByText(/Clone the repository/).closest('[lang]')).not.toBeNull();
    expect(screen.getByText('Personal budgeting: expenses, income, bills and savings goals, with statement import.')).toHaveAttribute('lang', 'en-GB');
  });

  it('shows warning notes as alerts and the other notes as a calm list, and puts Getting started first', () => {
    render(<ProjectDetail project={full} />);
    const alerts = screen.getAllByText('Migrations').map((el) => el.closest('[data-slot="alert"]')).filter(Boolean);
    expect(alerts).toHaveLength(1);
    expect(screen.getByText('Lockfile').closest('[data-slot="alert"]')).toBeNull();
    expect(screen.getByText('Unmarked note').closest('[data-slot="alert"]')).toBeNull();
    const links = within(screen.getByRole('navigation', { name: 'On this page' })).getAllByRole('link').map((a) => a.textContent);
    expect(links.slice(0, 2)).toEqual(['Getting started', 'Know before you touch it']);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings.indexOf('Getting started')).toBeLessThan(headings.indexOf('Know before you touch it'));
  });

  it('has an "On this page" menu that only links to sections that exist', () => {
    render(<ProjectDetail project={full} />);
    const menu = within(screen.getByRole('navigation', { name: 'On this page' }));
    expect(menu.getAllByRole('link')).toHaveLength(9);
    for (const link of menu.getAllByRole('link')) {
      const id = link.getAttribute('href')!.slice(1);
      expect(document.getElementById(id), id).not.toBeNull();
    }
    expect(sectionId('Know before you touch it')).toBe('know-before-you-touch-it');
    expect(sectionId('Environment variables')).toBe('environment-variables');
    expect(sectionId('Docs in the repository')).toBe('docs-in-the-repository');
  });

  it('says so when the project has no project block yet, and offers fewer sections', async () => {
    const { container } = render(<ProjectDetail project={bare} />);
    expect(screen.getByText('No project information yet')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Getting started' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'On this page' })).getAllByRole('link')).toHaveLength(1);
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
