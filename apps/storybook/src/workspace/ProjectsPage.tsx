import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@pongpakbn/ui';
import { ExternalLinkIcon, icons, type IconName } from '@pongpakbn/icons';

type Drift = 'current' | 'behind' | 'outdated' | 'unknown';

export interface ProjectEntry {
  id: string;
  status: 'active' | 'deprecated';
  name: string;
  description: string;
  icon: string;
  brand: string;
  links: { app: string; storybook?: string; docs?: string; repo?: string };
  pages: { id: string; title: string; path: string }[];
  designSystem: { overall: Drift; packages: Record<string, { installed: string; current: string | null; state: Drift }> };
  builtAt: string;
  commit: string | null;
  lastSuccessAt: string;
  lastError: string | null;
}

export interface ProjectsData {
  current: Record<string, string>;
  projects: ProjectEntry[];
}

const driftLabel: Record<Drift, string> = { current: 'Current', behind: 'Behind', outdated: 'Outdated', unknown: 'Unknown' };
const driftTone = { current: 'success', behind: 'warning', outdated: 'danger', unknown: 'neutral' } as const;

const linkLabels: [keyof ProjectEntry['links'], string][] = [['app', 'App'], ['storybook', 'Storybook'], ['docs', 'Docs'], ['repo', 'Repository']];
const day = (iso: string) => iso.slice(0, 10);

function ProjectCard({ project }: { project: ProjectEntry }) {
  const Icon = icons[project.icon as IconName] ?? icons.grid;
  const { overall, packages } = project.designSystem;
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
        <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0 text-body-sm">
          {linkLabels.filter(([key]) => project.links[key]).map(([key, label]) => (
            <li key={key}>
              <a className="inline-flex items-center gap-inline-xs text-text-link underline" href={project.links[key]} target="_blank" rel="noreferrer">
                {label}
                <ExternalLinkIcon size="sm" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>

        <table className="w-full text-body-sm">
          <caption className="sr-only">{project.name}: @pongpakbn packages in use</caption>
          <thead>
            <tr className="text-start text-text-secondary">
              <th scope="col" className="py-inset-xs text-start font-normal">Package</th>
              <th scope="col" className="py-inset-xs text-start font-normal">In use</th>
              <th scope="col" className="py-inset-xs text-start font-normal">Here</th>
              <th scope="col" className="py-inset-xs text-start font-normal">State</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(packages).map(([name, p]) => (
              <tr key={name} className="border-t border-border-subtle">
                <th scope="row" className="py-inset-xs text-start font-normal">{name}</th>
                <td className="py-inset-xs tabular-nums">{p.installed}</td>
                <td className="py-inset-xs tabular-nums">{p.current ?? 'none'}</td>
                <td className="py-inset-xs"><Badge tone={driftTone[p.state]}>{driftLabel[p.state]}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>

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
