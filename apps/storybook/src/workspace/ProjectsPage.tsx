import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@pongpakbn/ui';
import { icons, type IconName } from '@pongpakbn/icons';
import { DriftTable, LinkList, day, detailHref, driftLabel, driftTone } from './parts';
import type { ProjectEntry, ProjectsData } from './types';

export type { ProjectEntry, ProjectsData } from './types';

function ProjectCard({ project }: { project: ProjectEntry }) {
  const Icon = icons[project.icon as IconName] ?? icons.grid;
  const { overall } = project.designSystem;
  return (
    <Card variant="outlined" data-testid={`project-${project.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-inline-md">
          <div className="flex items-center gap-inline-sm">
            <Icon size="lg" aria-hidden="true" />
            <CardTitle as="h3">{project.name}</CardTitle>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-inline-xs">
            {project.status === 'deprecated' && <Badge tone="warning">Deprecated</Badge>}
            <Badge tone={driftTone[overall]}>Design system: {driftLabel[overall]}</Badge>
          </div>
        </div>
        {project.description && <CardDescription>{project.description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-inline-md">
          <LinkList links={project.links} />
          {project.project && (
            <a className="text-body-sm text-text-link underline" href={detailHref(project.name)} target="_top">Project details</a>
          )}
        </div>

        <DriftTable project={project} />

        {project.pages.length > 0 && (
          <details className="text-body-sm">
            <summary className="cursor-pointer text-text-secondary">{project.pages.length} pages</summary>
            <ul className="m-0 mt-stack-xs flex list-none flex-col gap-stack-xs p-0">
              {project.pages.map((page) => (
                <li key={page.id}>
                  <a className="text-text-link underline" href={new URL(page.path, project.links.app).href} target="_blank" rel="noreferrer">{page.title}</a>
                  <span className="ms-inline-xs text-text-secondary">{page.path}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <p className="text-caption text-text-secondary">
          Built {day(project.builtAt)}{project.commit ? ` (${project.commit.slice(0, 7)})` : ''}. Last sync {day(project.lastSuccessAt)}.
        </p>
        {project.lastError && (
          <p role="status" className="text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ProjectsPage({ data }: { data: ProjectsData }) {
  if (data.projects.length === 0) {
    return <EmptyState title="No projects yet" description="A project appears here once it is registered as active in registry/projects and its manifest has synced." />;
  }
  return (
    <div className="flex flex-col gap-stack-md">
      <p className="text-body-sm text-text-secondary">
        Current here: {Object.entries(data.current).filter(([name]) => ['@pongpakbn/ui', '@pongpakbn/tokens', '@pongpakbn/themes', '@pongpakbn/icons'].includes(name)).map(([name, v]) => `${name.replace('@pongpakbn/', '')} ${v}`).join(', ')}
      </p>
      <div className="grid gap-stack-md md:grid-cols-2">
        {data.projects.map((project) => <ProjectCard key={project.id} project={project} />)}
      </div>
    </div>
  );
}
