import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectDetail, sectionId } from '@/components/project-detail';
import { ProjectsHome } from '@/components/projects-home';
import { projectHref } from '@/components/parts';
import { findProject, projectsData } from '@/lib/projects';
import { bare, current, full, notAdopted, sample } from './fixtures';

// color-contrast needs real layout and colors: it is enforced at the token level (tools/token-lint) and in the browser.
async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  const message = results.violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.html).join('\n  ')}`).join('\n');
  if (results.violations.length) throw new Error(`axe found ${results.violations.length} violation(s):\n${message}`);
}

const openMaintain = () => userEvent.click(screen.getByRole('tab', { name: 'Maintain' }));

afterEach(() => { window.location.hash = ''; });

const tiles = () => within(screen.getByRole('group', { name: 'Filter projects by status' })).getAllByRole('button').map((b) => [b.firstElementChild?.textContent, b.lastElementChild?.textContent]);

describe('ProjectsHome', () => {
  it('counts projects by reachability and design-system state', () => {
    render(<ProjectsHome data={sample} />);
    expect(tiles()).toEqual([['All', '2'], ['Reachable', '1/2'], ['Current', '0'], ['Behind', '1'], ['Outdated', '1']]);
  });

  it('counts a project without any @pongpakbn/* package as Not adopted, and only shows that tile when one exists', () => {
    render(<ProjectsHome data={{ current, projects: [full, notAdopted] }} />);
    expect(tiles()).toEqual([['All', '2'], ['Reachable', '2/2'], ['Current', '0'], ['Behind', '1'], ['Outdated', '0'], ['Not adopted', '1']]);
    expect(within(screen.getByTestId('project-sample-timer')).getByText('Not adopted')).toBeInTheDocument();
  });

  it('shows a tile per project with its status badges, the last deploy, the sync error and a link to its page', async () => {
    const { container } = render(<ProjectsHome data={sample} />);
    const ledger = screen.getByTestId('project-sample-ledger');
    expect(within(ledger).getByText('Reachable')).toBeInTheDocument();
    expect(within(ledger).getByText('Behind')).toBeInTheDocument();
    expect(within(ledger).getByText(/Next\.js 16\.3\.6/)).toBeInTheDocument();
    expect(within(ledger).getByText(/Last deploy 2026-11-23/)).toBeInTheDocument();
    // next/link adds the trailing slash itself when the app config says trailingSlash, which a unit test has no config for.
    expect(within(ledger).getByRole('link', { name: 'Sample Ledger' }).getAttribute('href')).toMatch(/^\/projects\/sample-ledger\/?$/);
    const reader = screen.getByTestId('project-sample-reader');
    expect(within(reader).getByText('Deprecated')).toBeInTheDocument();
    expect(within(reader).getByText('Unreachable')).toBeInTheDocument();
    expect(within(reader).getByText('Outdated')).toBeInTheDocument();
    expect(within(reader).getByText('No project information yet', { exact: false })).toBeInTheDocument();
    expect(within(reader).getByText(/Latest sync failed, showing the last good copy: HTTP 503/)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('switches to a dense list with a status column and one row per project', async () => {
    const { container } = render(<ProjectsHome data={sample} />);
    await userEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(screen.getByRole('table', { name: 'Projects in the Workspace' })).toBeInTheDocument();
    const row = screen.getByTestId('row-sample-ledger');
    expect(within(row).getByText('Reachable')).toBeInTheDocument();
    expect(within(row).getByText('Behind')).toBeInTheDocument();
    expect(within(row).getByText('16.3.6')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Sample Ledger' })).toBeInTheDocument();
    expect(within(screen.getByTestId('row-sample-reader')).getByText('Unreachable')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows optional auth and compliance badges when present and omits them gracefully for older snapshots', async () => {
    const withSignals = {
      ...full,
      auth: { provider: 'workspace', packageVersion: '0.18.1' },
      compliance: { eslintPlugin: true, stylelintConfig: true, strictTheme: true, wdsAllowCount: 0, emojiViolations: 0 },
    };
    const withIssues = {
      ...bare,
      auth: { provider: 'custom' },
      compliance: { eslintPlugin: false, stylelintConfig: true, strictTheme: true, wdsAllowCount: 0, emojiViolations: 0 },
    };
    const { container } = render(<ProjectsHome data={{ current, projects: [withSignals, withIssues] }} />);
    expect(within(screen.getByTestId('project-sample-ledger')).getByText('Workspace SSO')).toBeInTheDocument();
    expect(within(screen.getByTestId('project-sample-ledger')).getByText('Compliant')).toBeInTheDocument();
    expect(within(screen.getByTestId('project-sample-reader')).getByText('Custom')).toBeInTheDocument();
    expect(within(screen.getByTestId('project-sample-reader')).getByText('Compliance issues')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(within(screen.getByTestId('row-sample-ledger')).getByText('Workspace SSO')).toBeInTheDocument();
    expect(within(screen.getByTestId('row-sample-reader')).getByText('Custom')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('filters the projects by clicking a status tile, and clears with All', async () => {
    render(<ProjectsHome data={sample} />);
    const behind = screen.getByRole('button', { name: /Behind/ });
    expect(behind).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(behind);
    expect(behind).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('project-sample-ledger')).toBeInTheDocument();
    expect(screen.queryByTestId('project-sample-reader')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Current/ }));
    expect(screen.getByText('No projects in this state')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Reachable/ }));
    expect(screen.getByTestId('project-sample-ledger')).toBeInTheDocument();
    expect(screen.queryByTestId('project-sample-reader')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^All/ }));
    expect(screen.getByTestId('project-sample-reader')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Behind/ }));
    await userEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(screen.getByTestId('row-sample-ledger')).toBeInTheDocument();
    expect(screen.queryByTestId('row-sample-reader')).not.toBeInTheDocument();
  });

  it('keeps the drift legend out of the way until asked for', async () => {
    render(<ProjectsHome data={sample} />);
    const toggle = screen.getByRole('button', { name: 'What the states mean' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('drift-legend')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(screen.getByTestId('drift-legend')).getByText('A lower major.')).toBeInTheDocument();
    expect(screen.getByText('tokens 0.5.0')).toBeInTheDocument();
  });

  it('shows an empty state when nothing is registered yet', () => {
    render(<ProjectsHome data={{ current, projects: [] }} />);
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
  });
});

describe('ProjectDetail: Status tab', () => {
  it('opens on Status with health, last deploy and design-system cards, then the version table and the pages', async () => {
    const { container } = render(<ProjectDetail project={full} />);
    expect(screen.getByRole('tab', { name: 'Status' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Sample Ledger', level: 1 })).toBeInTheDocument();
    for (const name of ['Health', 'Design system', 'Pages']) expect(screen.getByRole('heading', { name, level: 2 })).toBeInTheDocument();
    for (const name of ['Reachability', 'Last deploy', 'Design system']) expect(screen.getByRole('heading', { name, level: 3 }), name).toBeInTheDocument();
    expect(screen.getByText('HTTP 200 in 184 ms')).toBeInTheDocument();
    expect(screen.getByText(/Checked 2026-11-23 when the manifest was fetched. Not a live monitor./)).toBeInTheDocument();
    expect(screen.getByText('2026-11-23')).toBeInTheDocument();
    expect(screen.getByText('10:00 UTC - commit a1b2c3d')).toBeInTheDocument();
    expect(screen.getByText('0 of 1 packages current')).toBeInTheDocument();
    // The maintainer sections are on the other tab.
    expect(screen.queryByRole('heading', { name: 'Getting started' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('renders auth and compliance cards on ProjectDetail when present', async () => {
    const withSignals = {
      ...full,
      auth: { provider: 'workspace', packageVersion: '0.18.1' },
      compliance: { eslintPlugin: true, stylelintConfig: true, strictTheme: true, wdsAllowCount: 2, emojiViolations: 0 },
    };
    const { container } = render(<ProjectDetail project={withSignals} />);
    expect(screen.getAllByText('Workspace SSO').length).toBeGreaterThan(0);
    expect(screen.getByText('@pongpakbn/auth 0.18.1')).toBeInTheDocument();
    expect(screen.getAllByText('Compliant (2 allow)').length).toBeGreaterThan(0);
    await expectNoAxeViolations(container);
  });

  it('says what went wrong when the site is unreachable, and keeps the last good copy visible', () => {
    render(<ProjectDetail project={bare} />);
    expect(screen.getAllByText('Unreachable').length).toBeGreaterThan(0);
    expect(screen.getAllByText('HTTP 503').length).toBeGreaterThan(0);
    expect(screen.getByText(/Latest sync failed, showing the last good copy: HTTP 503/)).toBeInTheDocument();
  });

  it('says a project has not adopted the design system instead of showing an empty version table', async () => {
    const { container } = render(<ProjectDetail project={notAdopted} />);
    expect(screen.getAllByText(/Not adopted/).length).toBeGreaterThan(0);
    expect(screen.getByText('No @pongpakbn/* package installed yet')).toBeInTheDocument();
    expect(screen.getByText(/has not adopted the design system/)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: /packages in use/ })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('has an "On this page" menu that only links to sections on the tab', () => {
    render(<ProjectDetail project={full} />);
    const links = within(screen.getByRole('navigation', { name: 'On this page' })).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Health', 'Design system', 'Pages']);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Projects/Sample Ledger');
    for (const link of links) expect(document.getElementById(link.getAttribute('href')!.slice(1)), link.textContent ?? '').not.toBeNull();
    expect(sectionId('Know before you touch it')).toBe('know-before-you-touch-it');
    expect(sectionId('Environment variables')).toBe('environment-variables');
  });
});

describe('ProjectDetail: Maintain tab', () => {
  it('shows every section a maintainer needs, names only for env vars, and links docs to the repository', async () => {
    const { container } = render(<ProjectDetail project={full} />);
    await openMaintain();
    for (const name of ['Getting started', 'Know before you touch it', 'Commands', 'Stack', 'Environments', 'Environment variables', 'Docs in the repository']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getByText('DATABASE_URL')).toBeInTheDocument();
    expect(screen.getByText('Names only, from .env.example. Values are never published here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /README\.md/ })).toHaveAttribute('href', 'https://github.com/example/ledger/blob/HEAD/README.md');
    expect(screen.queryByRole('link', { name: /DEPLOY\.md/ })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('has a menu in the order of the page and every link lands on a section', async () => {
    render(<ProjectDetail project={full} />);
    await openMaintain();
    const links = within(screen.getByRole('navigation', { name: 'On this page' })).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Getting started', 'Know before you touch it', 'Commands', 'Stack', 'Environments', 'Environment variables', 'Docs in the repository']);
    for (const link of links) expect(document.getElementById(link.getAttribute('href')!.slice(1)), link.textContent ?? '').not.toBeNull();
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings.indexOf('Getting started')).toBeLessThan(headings.indexOf('Know before you touch it'));
  });

  it('marks the project-authored prose with its language and leaves the site chrome alone', async () => {
    const { container } = render(<ProjectDetail project={full} />);
    await openMaintain();
    const marked = [...container.querySelectorAll('[lang]')];
    expect(marked.length).toBeGreaterThan(4);
    for (const el of marked) expect(el.getAttribute('lang')).toBe('en-GB');
    expect(screen.getByRole('heading', { name: 'Getting started' }).closest('[lang]')).toBeNull();
    expect(screen.getByText(/Clone the repository/).closest('[lang]')).not.toBeNull();
    expect(screen.getByText('Personal budgeting: expenses, income, bills and savings goals, with statement import.')).toHaveAttribute('lang', 'en-GB');
  });

  it('copies a script and an environment variable name with one click', async () => {
    const user = userEvent.setup();
    render(<ProjectDetail project={full} />);
    await user.click(screen.getByRole('tab', { name: 'Maintain' }));
    await user.click(screen.getByRole('button', { name: 'Copy npm run build' }));
    expect(await navigator.clipboard.readText()).toBe('npm run build');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy DATABASE_URL' }));
    expect(await navigator.clipboard.readText()).toBe('DATABASE_URL');
  });

  it('shows pages as link cards with their path and balances five status cards', async () => {
    const withSignals = { ...full, auth: { provider: 'workspace' }, compliance: { eslintPlugin: true } };
    render(<ProjectDetail project={withSignals} />);
    const reports = screen.getByRole('link', { name: /Reports/ });
    expect(reports).toHaveAttribute('href', 'https://ledger.example.dev/reports');
    expect(within(reports).getByText('/reports')).toBeInTheDocument();
    const cards = screen.getAllByRole('heading', { level: 3 }).map((h) => h.closest('[data-slot="card"]')!.className);
    expect(cards).toHaveLength(5);
    expect(cards.filter((c) => c.includes('md:col-span-2'))).toHaveLength(3);
    expect(cards.filter((c) => c.includes('md:col-span-3'))).toHaveLength(2);
  });

  it('puts the header actions on the right', () => {
    render(<ProjectDetail project={full} />);
    expect(screen.getByRole('link', { name: /Open App/ })).toHaveAttribute('href', 'https://ledger.example.dev/');
    expect(screen.getByRole('link', { name: /Repository/ })).toHaveAttribute('href', 'https://github.com/example/ledger');
    expect(screen.queryByRole('link', { name: /^Docs/ })).not.toBeInTheDocument();
  });

  it('shows warning notes as alerts and the other notes as a calm list', async () => {
    render(<ProjectDetail project={full} />);
    await openMaintain();
    const alerts = screen.getAllByText('Migrations').map((el) => el.closest('[data-slot="alert"]')).filter(Boolean);
    expect(alerts).toHaveLength(1);
    expect(screen.getByText('Lockfile').closest('[data-slot="alert"]')).toBeNull();
    expect(screen.getByText('Unmarked note').closest('[data-slot="alert"]')).toBeNull();
  });

  it('says so when the project has no project block yet', async () => {
    const { container } = render(<ProjectDetail project={bare} />);
    await openMaintain();
    expect(screen.getByText('No project information yet')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Getting started' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('opens this tab when the URL points at one of its sections, and the Status tab for a status section', async () => {
    window.location.hash = '#environment-variables';
    const { unmount } = render(<ProjectDetail project={full} />);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Maintain' })).toHaveAttribute('aria-selected', 'true'));
    expect(document.getElementById('environment-variables')).not.toBeNull();
    unmount();

    window.location.hash = '#design-system';
    render(<ProjectDetail project={full} />);
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Status' })).toHaveAttribute('aria-selected', 'true'));
    expect(document.getElementById('design-system')).not.toBeNull();
  });

  it('follows a hash change on the same page', async () => {
    render(<ProjectDetail project={full} />);
    expect(screen.getByRole('tab', { name: 'Status' })).toHaveAttribute('aria-selected', 'true');
    window.location.hash = '#commands';
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Maintain' })).toHaveAttribute('aria-selected', 'true'));
  });
});

describe('ProjectDetail: missing project', () => {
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
