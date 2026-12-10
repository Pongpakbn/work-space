'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, SegmentedControl, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@pongpakbn/ui';
import type { Drift, ProjectEntry, ProjectsData } from '@/lib/types';
import { healthOf, reachableCount } from '@/lib/health';
import { LinkList, authBadge, complianceBadge, day, driftLabel, driftTone, projectHref } from './parts';
import { ProjectMark } from './project-mark';

const DRIFTS: Drift[] = ['current', 'behind', 'outdated', 'unknown', 'none'];
/** Shown only when a project is in that state: they are the exceptions, not the scale. */
const ONLY_WHEN_PRESENT: Drift[] = ['unknown', 'none'];

function Summary({ projects }: { projects: ProjectEntry[] }) {
  const count = (d: Drift) => projects.filter((p) => p.designSystem.overall === d).length;
  const { reachable, checked } = reachableCount(projects);
  const tiles: [string, string | number, string][] = [
    ['Projects', projects.length, 'text-text-primary'],
    ['Reachable', checked ? `${reachable}/${checked}` : '-', reachable === checked ? 'text-text-primary' : 'text-feedback-danger-foreground'],
    ...DRIFTS.filter((d) => !ONLY_WHEN_PRESENT.includes(d) || count(d) > 0).map((d): [string, string | number, string] => [driftLabel[d], count(d), 'text-text-primary']),
  ];
  return (
    <dl className={`m-0 grid grid-cols-2 gap-stack-sm sm:grid-cols-3 ${tiles.length > 5 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
      {tiles.map(([label, n, tone]) => (
        <Card key={label} variant="outlined" padding="sm">
          <dt className="text-label-md text-text-secondary">{label}</dt>
          <dd className={`m-0 text-heading-lg tabular-nums ${tone}`}>{n}</dd>
        </Card>
      ))}
    </dl>
  );
}

function Tile({ project }: { project: ProjectEntry }) {
  const { overall } = project.designSystem;
  const health = healthOf(project);
  const auth = authBadge(project.auth);
  const compliance = complianceBadge(project.compliance);
  const next = project.project?.stack?.find((s) => s.name === 'next');
  return (
    <li className="flex">
      <Card variant="outlined" className="relative w-full transition-shadow hover:shadow-(--wds-card-elevation)" data-testid={`project-${project.id}`}>
        <CardHeader>
          <div className="flex items-start gap-inline-md">
            <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-stack-xs">
              <CardTitle as="h2">
                {/* The title link covers the whole card; the links below sit above it. */}
                <Link href={projectHref(project.id)} className="wds-focus-ring text-text-primary no-underline after:absolute after:inset-0 after:content-['']">{project.name}</Link>
              </CardTitle>
              {project.description && <CardDescription>{project.description}</CardDescription>}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-inline-xs">
            {project.status === 'deprecated' && <Badge tone="warning">Deprecated</Badge>}
            <Badge tone={health.tone}>{health.label}</Badge>
            <Badge tone={driftTone[overall]}>Design system: {driftLabel[overall]}</Badge>
            {auth && <Badge tone={auth.tone}>Sign-in: {auth.label}</Badge>}
            {compliance && <Badge tone={compliance.tone}>{compliance.label}</Badge>}
            {next && <Badge tone="neutral">next {next.version}</Badge>}
          </div>
          <div className="relative z-10 w-fit"><LinkList links={project.links} /></div>
          <CardDescription>
            Last deploy {day(project.builtAt)}. {project.project ? `${project.pages.length} pages` : 'No project information yet'}.
          </CardDescription>
          {project.lastError && <p role="status" className="m-0 text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>}
        </CardContent>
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
            return (
              <TableRow key={p.id} data-testid={`row-${p.id}`}>
                <TableCell>
                  <span className="inline-flex items-center gap-inline-sm">
                    <ProjectMark id={p.id} icon={p.icon} accent={p.accent} size="sm" />
                    <Link href={projectHref(p.id)} className="text-label-md text-text-link underline">{p.name}</Link>
                    {p.status === 'deprecated' && <Badge tone="warning">Deprecated</Badge>}
                  </span>
                </TableCell>
                <TableCell><Badge tone={healthOf(p).tone}>{healthOf(p).label}</Badge></TableCell>
                <TableCell><Badge tone={driftTone[p.designSystem.overall]}>{driftLabel[p.designSystem.overall]}</Badge></TableCell>
                {showAuth && <TableCell>{auth ? <Badge tone={auth.tone}>{auth.label}</Badge> : '-'}</TableCell>}
                {showCompliance && <TableCell>{compliance ? <Badge tone={compliance.tone}>{compliance.label}</Badge> : '-'}</TableCell>}
                <TableCell className="tabular-nums">{p.project?.stack?.find((s) => s.name === 'next')?.version ?? '-'}</TableCell>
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

/** The Workspace home: totals, then every project as a tile or, for a denser view, a table. */
export function ProjectsHome({ data }: { data: ProjectsData }) {
  const [view, setView] = useState<'tiles' | 'list'>('tiles');
  if (data.projects.length === 0) {
    return <EmptyState title="No projects yet" description="A project appears here once it is registered as active in registry/projects and its manifest has synced." />;
  }
  return (
    <div className="flex flex-col gap-stack-lg">
      <Summary projects={data.projects} />
      <div className="flex flex-wrap items-center justify-between gap-inline-md">
        <p className="m-0 text-body-sm text-text-secondary">
          Current in the design system repository: {['ui', 'tokens', 'themes', 'icons'].map((n) => `${n} ${data.current[`@pongpakbn/${n}`] ?? '?'}`).join(', ')}
        </p>
        <SegmentedControl
          aria-label="View"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[{ value: 'tiles', label: 'Tiles' }, { value: 'list', label: 'List' }]}
        />
      </div>
      {view === 'tiles'
        ? <ul className="m-0 grid list-none gap-stack-md p-0 md:grid-cols-2 xl:grid-cols-3" aria-label="Projects">{data.projects.map((p) => <Tile key={p.id} project={p} />)}</ul>
        : <List projects={data.projects} />}
    </div>
  );
}
