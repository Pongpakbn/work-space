import type { ReactNode } from 'react';
import { Alert, Badge } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { DriftTable, LinkList, day, driftLabel, driftTone } from './parts';
import { ProjectMark } from './project-mark';
import { SECTION, sectionId } from '../lib/sections';
import type { ProjectEntry } from '../lib/types';

export { sectionId };

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section id={sectionId(title)} aria-label={title} className="flex scroll-mt-[6rem] flex-col gap-stack-sm">
      <h3 className="m-0 text-heading-sm text-text-primary">{title}</h3>
      {note && <p className="m-0 text-caption text-text-secondary">{note}</p>}
      {children}
    </section>
  );
}

const th = 'py-inset-xs text-start font-normal text-text-secondary';

/** One project's page: what it is, how to start, how it runs, what to know before touching it. Read-only. */
export function ProjectDetail({ project }: { project: ProjectEntry | undefined }) {
  if (!project) return <Alert tone="warning" title="Project not found in the registry data">Run npm run registry:sync to regenerate this page.</Alert>;
  const info = project.project;
  const { overall } = project.designSystem;

  // Which sections exist decides the "On this page" menu, so it never links to a section that is not there.
  const sections = [
    info?.gettingStarted?.length ? SECTION.gettingStarted : null,
    info?.notes?.length ? SECTION.notes : null,
    info?.commands?.length ? SECTION.commands : null,
    info?.stack?.length ? SECTION.stack : null,
    info?.environments?.length ? SECTION.environments : null,
    info?.envVars?.length ? SECTION.envVars : null,
    info?.docs?.length ? SECTION.docs : null,
    project.pages.length ? SECTION.pages : null,
    SECTION.designSystem,
  ].filter((s): s is string => s !== null);

  return (
    <div className="flex flex-col gap-stack-lg" data-testid={`project-detail-${project.id}`}>
      <header className="flex flex-col gap-stack-sm">
        <div className="flex flex-wrap items-center gap-inline-md">
          <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="lg" />
          <h2 className="m-0 text-heading-md text-text-primary">{project.name}</h2>
          {project.status === 'deprecated' && <Badge tone="warning">Deprecated</Badge>}
          <Badge tone={driftTone[overall]}>Design system: {driftLabel[overall]}</Badge>
        </div>
        <p lang={info?.summary ? info.lang : undefined} className="m-0 max-w-prose text-body-md text-text-primary">{info?.summary ?? project.description}</p>
        <LinkList links={project.links} />
        <p className="m-0 text-caption text-text-secondary">
          Built {day(project.builtAt)}{project.commit ? ` (${project.commit.slice(0, 7)})` : ''}. Last sync {day(project.lastSuccessAt)}.
        </p>
        {project.lastError && <p role="status" className="m-0 text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>}
        <nav aria-label="On this page" className="mt-stack-xs">
          <ul className="m-0 flex list-none flex-wrap gap-x-inline-md gap-y-stack-xs p-0 text-body-sm">
            {sections.map((s) => <li key={s}><a className="text-text-link underline" href={`#${sectionId(s)}`}>{s}</a></li>)}
          </ul>
        </nav>
      </header>

      {!info && (
        <Alert tone="info" title="No project information yet">
          This project's manifest has no project block. Add one to wds-workspace.config.json (see docs/architecture/11-workspace-registry.md, 11.14).
        </Alert>
      )}

      {info?.gettingStarted && info.gettingStarted.length > 0 && (
        <Section title={SECTION.gettingStarted}>
          <ol lang={info.lang} className="m-0 flex list-decimal flex-col gap-stack-xs ps-inset-lg text-body-md">
            {info.gettingStarted.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
        </Section>
      )}

      {info?.notes && info.notes.length > 0 && (
        <Section title={SECTION.notes} note="Warnings can lose data or break production if ignored. The rest is good to know.">
          <div className="flex flex-col gap-stack-sm">
            {info.notes.filter((n) => n.level === 'warning').map((n) => <Alert key={n.title} lang={info.lang} tone="warning" title={n.title}>{n.text}</Alert>)}
          </div>
          <dl lang={info.lang} className="m-0 flex flex-col gap-stack-sm text-body-md">
            {info.notes.filter((n) => n.level !== 'warning').map((n) => (
              <div key={n.title} className="border-s-2 border-border-default ps-inset-md">
                <dt className="text-label-md text-text-primary">{n.title}</dt>
                <dd className="m-0 text-text-secondary">{n.text}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {info?.commands && info.commands.length > 0 && (
        <Section title={SECTION.commands} note="From the scripts in package.json, read at build time.">
          <table className="w-full text-body-sm">
            <caption className="sr-only">{project.name}: commands</caption>
            <thead><tr><th scope="col" className={th}>Script</th><th scope="col" className={th}>Runs</th></tr></thead>
            <tbody>
              {info.commands.map((c) => (
                <tr key={c.name} className="border-t border-border-subtle">
                  <th scope="row" className="py-inset-xs text-start font-normal"><code>npm run {c.name}</code></th>
                  <td className="py-inset-xs"><code>{c.command}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      {info?.stack && info.stack.length > 0 && (
        <Section title={SECTION.stack} note="Declared versions from package.json, read at build time.">
          <ul className="m-0 flex list-none flex-wrap gap-inline-xs p-0">
            {info.stack.map((s) => <li key={s.name}><Badge tone="neutral">{s.name} {s.version}</Badge></li>)}
          </ul>
        </Section>
      )}

      {info?.environments && info.environments.length > 0 && (
        <Section title={SECTION.environments}>
          <ul className="m-0 flex list-none flex-col gap-stack-xs p-0 text-body-md">
            {info.environments.map((e) => (
              <li key={e.name} className="flex flex-wrap items-baseline gap-x-inline-sm">
                <span className="text-label-md">{e.name}</span>
                {e.host && <span className="text-text-secondary">{e.host}</span>}
                {e.url && <a className="inline-flex items-center gap-inline-xs text-text-link underline" href={e.url} target="_blank" rel="noreferrer">{e.url.replace(/^https:\/\//, '')}<ExternalLinkIcon size="sm" aria-hidden="true" /></a>}
                {e.notes && <span lang={info.lang} className="text-body-sm text-text-secondary">{e.notes}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {info?.envVars && info.envVars.length > 0 && (
        <Section title={SECTION.envVars} note="Names only, from .env.example. Values are never published here.">
          <table className="w-full text-body-sm">
            <caption className="sr-only">{project.name}: environment variable names</caption>
            <thead><tr><th scope="col" className={th}>Name</th><th scope="col" className={th}>Note</th></tr></thead>
            <tbody>
              {info.envVars.map((v) => (
                <tr key={v.name} className="border-t border-border-subtle">
                  <th scope="row" className="py-inset-xs text-start font-normal"><code>{v.name}</code></th>
                  <td lang={info.lang} className="py-inset-xs text-text-secondary">{v.note ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      {info?.docs && info.docs.length > 0 && (
        <Section title={SECTION.docs} note="Links open the repository, which may be private.">
          <ul className="m-0 flex list-none flex-col gap-stack-xs p-0 text-body-md">
            {info.docs.map((d) => (
              <li key={d.path} className="flex flex-wrap items-baseline gap-x-inline-sm">
                {d.url
                  ? <a className="inline-flex items-center gap-inline-xs text-text-link underline" href={d.url} target="_blank" rel="noreferrer">{d.title}<ExternalLinkIcon size="sm" aria-hidden="true" /></a>
                  : <span>{d.title}</span>}
                <code className="text-caption text-text-secondary">{d.path}</code>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {project.pages.length > 0 && (
        <Section title={SECTION.pages}>
          <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0 text-body-sm">
            {project.pages.map((page) => (
              <li key={page.id}>
                <a className="text-text-link underline" href={new URL(page.path, project.links.app).href} target="_blank" rel="noreferrer">{page.title}</a>
                <span className="ms-inline-xs text-text-secondary">{page.path}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={SECTION.designSystem}>
        <DriftTable project={project} />
      </Section>
    </div>
  );
}
