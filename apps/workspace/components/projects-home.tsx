'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLinkIcon, InfoIcon } from '@pongpakbn/icons';
import { Badge, Card, EmptyState, SegmentedControl, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@pongpakbn/ui';
import type { Drift, ProjectEntry, ProjectsData } from '@/lib/types';
import { healthOf, reachableCount } from '@/lib/health';
import { LinkList, StatusDot, StatusLabel, authBadge, complianceBadge, day, driftLabel, driftTone, projectHref } from './parts';
import { ProjectMark } from './project-mark';

const DRIFTS: Drift[] = ['current', 'behind', 'outdated', 'unknown', 'none'];
/** Shown only when a project is in that state: they are the exceptions, not the scale. */
const ONLY_WHEN_PRESENT: Drift[] = ['unknown', 'none'];

type Filter = 'all' | 'reachable' | Drift;

const isReachable = (p: ProjectEntry) => {
  const state = healthOf(p).state;
  return state === 'reachable' || state === 'manifest-problem';
};

const matchesFilter = (p: ProjectEntry, filter: Filter) =>
  filter === 'all' ? true : filter === 'reachable' ? isReachable(p) : p.designSystem.overall === filter;

const nextOf = (p: ProjectEntry) => p.project?.stack?.find((s) => s.name === 'next')?.version;

const LEGEND: [Drift, string][] = [
  ['current', 'The same version as the repository.'],
  ['behind', 'A lower minor or patch.'],
  ['outdated', 'A lower major.'],
  ['unknown', 'Ahead of the repository, or not published from it.'],
  ['none', 'No @pongpakbn/* package installed yet.'],
];

function Legend() {
  return (
    <Card variant="outlined" padding="sm" id="drift-legend" data-testid="drift-legend">
      <dl className="m-0 grid gap-x-inline-lg gap-y-stack-xs text-body-sm sm:grid-cols-2 lg:grid-cols-3">
        {LEGEND.map(([drift, text]) => (
          <div key={drift} className="flex flex-col">
            <dt className="text-label-md text-text-primary"><StatusLabel tone={driftTone[drift]}>{driftLabel[drift]}</StatusLabel></dt>
            <dd className="m-0 text-text-secondary">{text}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Summary({ projects, filter, onFilter }: { projects: ProjectEntry[]; filter: Filter; onFilter: (f: Filter) => void }) {
  const count = (d: Drift) => projects.filter((p) => p.designSystem.overall === d).length;
  const { reachable, checked } = reachableCount(projects);
  const tiles: { id: Filter; label: string; value: string | number; tone: 'success' | 'warning' | 'danger' | 'neutral' | null }[] = [
    { id: 'all', label: 'All', value: projects.length, tone: null },
    { id: 'reachable', label: 'Reachable', value: checked ? `${reachable}/${checked}` : '-', tone: reachable === checked ? 'success' : 'danger' },
    ...DRIFTS.filter((d) => !ONLY_WHEN_PRESENT.includes(d) || count(d) > 0).map((d) => ({ id: d as Filter, label: driftLabel[d], value: count(d), tone: driftTone[d] })),
  ];
  return (
    <div role="group" aria-label="Filter projects by status" className="grid grid-cols-2 gap-stack-sm sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
      {tiles.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={filter === t.id}
          data-testid={`filter-${t.id}`}
          onClick={() => onFilter(t.id)}
          className="wds-focus-ring flex flex-col items-start gap-stack-xs rounded-container-sm border border-border-subtle bg-surface-card px-inset-md py-inset-sm text-start transition-colors hover:bg-background-subtle aria-pressed:border-border-strong aria-pressed:bg-background-subtle"
        >
          <span className="inline-flex items-center gap-inline-xs text-label-md text-text-secondary">
            {t.tone && <StatusDot tone={t.tone} />}
            {t.label}
          </span>
          <span className="text-heading-md tabular-nums text-text-primary">{t.value}</span>
        </button>
      ))}
    </div>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-[2px]">
      <dt className="text-caption text-text-secondary">{label}</dt>
      <dd className="m-0 truncate text-body-sm text-text-primary">{children}</dd>
    </div>
  );
}

function Tile({ project }: { project: ProjectEntry }) {
  const { overall } = project.designSystem;
  const health = healthOf(project);
  const auth = authBadge(project.auth);
  const compliance = complianceBadge(project.compliance);
  const next = nextOf(project);
  const { app, repo } = project.links;
  return (
    <li className="flex">
      <Card variant="outlined" className="relative w-full gap-stack-sm transition-colors hover:border-border-strong" data-testid={`project-${project.id}`}>
        <div className="flex items-start gap-inline-md">
          <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="md" />
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <h2 className="m-0 truncate text-heading-sm text-text-primary">
              {/* The title link covers the whole card; the links below sit above it. */}
              <Link href={projectHref(project.id)} className="wds-focus-ring text-text-primary no-underline after:absolute after:inset-0 after:content-['']">{project.name}</Link>
            </h2>
            <span className="inline-flex items-center gap-inline-xs text-caption text-text-secondary"><StatusLabel tone={health.tone}>{health.label}</StatusLabel></span>
          </div>
          <div className="relative z-10 flex items-center gap-inline-xs">
            {project.status === 'deprecated' && <Badge tone="warning" emphasis="tint">Deprecated</Badge>}
            {app && <a href={app} target="_blank" rel="noreferrer" aria-label={`${project.name} app`} className="wds-focus-ring inline-flex items-center gap-[2px] rounded-control-sm px-inset-xs text-caption text-text-link hover:underline">App<ExternalLinkIcon size="sm" aria-hidden="true" /></a>}
            {repo && <a href={repo} target="_blank" rel="noreferrer" aria-label={`${project.name} repository`} className="wds-focus-ring inline-flex items-center gap-[2px] rounded-control-sm px-inset-xs text-caption text-text-link hover:underline">Repository<ExternalLinkIcon size="sm" aria-hidden="true" /></a>}
          </div>
        </div>
        {project.description && <p className="m-0 line-clamp-2 text-body-sm text-text-secondary">{project.description}</p>}
        <dl className="m-0 grid grid-cols-3 gap-inline-md border-t border-border-subtle pt-stack-sm">
          <Meta label="Design system"><StatusLabel tone={driftTone[overall]}>{driftLabel[overall]}</StatusLabel></Meta>
          <Meta label="Sign-in">{auth ? <StatusLabel tone={auth.tone}>{auth.label}</StatusLabel> : <span className="text-text-secondary">Not reported</span>}</Meta>
          <Meta label="Compliance">{compliance ? <StatusLabel tone={compliance.tone}>{compliance.label}</StatusLabel> : <span className="text-text-secondary">Not reported</span>}</Meta>
        </dl>
        <p className="m-0 border-t border-border-subtle pt-stack-sm text-caption text-text-secondary">
          {[
            `Last deploy ${day(project.builtAt)}`,
            project.project ? `${project.pages.length} pages` : 'No project information yet',
            next ? `Next.js ${next}` : null,
          ].filter(Boolean).join(' · ')}
        </p>
        {project.lastError && <p role="status" className="m-0 text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>}
      </Card>
    </li>
  );
}

function List({ projects }: { projects: ProjectEntry[] }) {
  const showAuth = projects.some((p) => p.auth != null);
  const showCompliance = projects.some((p) => p.compliance != null);
  return (
    <Card variant="outlined" padding="none" className="overflow-hidden">
      <Table caption="Projects in the Workspace">
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Design system</TableHead>
            {showAuth && <TableHead>Sign-in</TableHead>}
            {showCompliance && <TableHead>Compliance</TableHead>}
            <TableHead>Next.js</TableHead>
            <TableHead>Last deploy</TableHead>
            <TableHead>Links</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((p) => {
            const auth = authBadge(p.auth);
            const compliance = complianceBadge(p.compliance);
            const health = healthOf(p);
            return (
              <TableRow key={p.id} data-testid={`row-${p.id}`} className="hover:bg-background-subtle">
                <TableCell>
                  <span className="inline-flex items-center gap-inline-sm">
                    <ProjectMark id={p.id} icon={p.icon} accent={p.accent} size="sm" />
                    <Link href={projectHref(p.id)} className="wds-focus-ring rounded-control-sm text-label-md text-text-primary hover:text-text-link hover:underline">{p.name}</Link>
                    {p.status === 'deprecated' && <Badge tone="warning" emphasis="tint">Deprecated</Badge>}
                  </span>
                </TableCell>
                <TableCell><StatusLabel tone={health.tone}>{health.label}</StatusLabel></TableCell>
                <TableCell><StatusLabel tone={driftTone[p.designSystem.overall]}>{driftLabel[p.designSystem.overall]}</StatusLabel></TableCell>
                {showAuth && <TableCell>{auth ? <StatusLabel tone={auth.tone}>{auth.label}</StatusLabel> : '-'}</TableCell>}
                {showCompliance && <TableCell>{compliance ? <StatusLabel tone={compliance.tone}>{compliance.label}</StatusLabel> : '-'}</TableCell>}
                <TableCell className="tabular-nums">{nextOf(p) ?? '-'}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">{day(p.builtAt)}</TableCell>
                <TableCell><LinkList links={p.links} /></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

/** The Workspace home: clickable status totals, then every project as a tile or, for a denser view, a table. */
export function ProjectsHome({ data }: { data: ProjectsData }) {
  const [view, setView] = useState<'tiles' | 'list'>('tiles');
  const [filter, setFilter] = useState<Filter>('all');
  const [legend, setLegend] = useState(false);
  if (data.projects.length === 0) {
    return <EmptyState title="No projects yet" description="A project appears here once it is registered as active in registry/projects and its manifest has synced." />;
  }
  const shown = data.projects.filter((p) => matchesFilter(p, filter));
  const versions = ['ui', 'tokens', 'themes', 'icons'];
  return (
    <div className="flex flex-col gap-stack-md">
      <Summary projects={data.projects} filter={filter} onFilter={setFilter} />
      <div className="flex flex-wrap items-center justify-between gap-inline-md">
        <div className="flex flex-wrap items-center gap-x-inline-md gap-y-stack-xs text-caption text-text-secondary">
          <span id="repo-versions-label">In the repository:</span>
          <ul aria-labelledby="repo-versions-label" className="m-0 flex list-none flex-wrap gap-inline-sm p-0">
            {versions.map((n) => (
              <li key={n} className="rounded-control-sm border border-border-subtle bg-background-subtle px-inset-xs py-[2px] tabular-nums text-text-primary">{n} {data.current[`@pongpakbn/${n}`] ?? '?'}</li>
            ))}
          </ul>
          <button
            type="button"
            aria-expanded={legend}
            aria-controls="drift-legend"
            onClick={() => setLegend((v) => !v)}
            className="wds-focus-ring inline-flex items-center gap-inline-xs rounded-control-sm px-inset-xs py-[2px] text-text-link hover:underline"
          >
            <InfoIcon size="sm" aria-hidden="true" />
            What the states mean
          </button>
        </div>
        <SegmentedControl
          aria-label="View"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[{ value: 'tiles', label: 'Tiles' }, { value: 'list', label: 'List' }]}
        />
      </div>
      {legend && <Legend />}
      {shown.length === 0
        ? <EmptyState variant="no-results" title="No projects in this state" description="Pick another status above, or All." />
        : view === 'tiles'
          ? <ul className="m-0 grid list-none gap-stack-md p-0 md:grid-cols-2 xl:grid-cols-3" aria-label="Projects">{shown.map((p) => <Tile key={p.id} project={p} />)}</ul>
          : <List projects={shown} />}
    </div>
  );
}
