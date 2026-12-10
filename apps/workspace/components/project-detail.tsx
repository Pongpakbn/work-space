import type { ReactNode } from 'react';
import { Alert, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { DriftTable, LinkList, authBadge, complianceBadge, day, driftLabel, driftTone } from './parts';
import { ProjectMark } from './project-mark';
import { ProjectTabs } from './project-tabs';
import { healthOf } from '@/lib/health';
import { SECTION, sectionId } from '@/lib/sections';
import type { ProjectEntry } from '@/lib/types';

export { sectionId };

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section id={sectionId(title)} aria-label={title} className="flex scroll-mt-[6rem] flex-col gap-stack-sm">
      <h2 className="m-0 text-heading-sm text-text-primary">{title}</h2>
      {note && <p className="m-0 text-caption text-text-secondary">{note}</p>}
      {children}
    </section>
  );
}

function PageMenu({ titles }: { titles: string[] }) {
  return (
    <nav aria-label="On this page">
      <ul className="m-0 flex list-none flex-wrap gap-x-inline-md gap-y-stack-xs p-0 text-body-sm">
        {titles.map((s) => <li key={s}><a className="text-text-link underline" href={`#${sectionId(s)}`}>{s}</a></li>)}
      </ul>
    </nav>
  );
}

const th = 'py-inset-xs text-start font-normal text-text-secondary';

function StatusCard({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <Card variant="outlined" padding="sm">
      <CardHeader>
        <CardTitle as="h3" className="text-label-md text-text-secondary">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
      <CardDescription className="text-caption">{note}</CardDescription>
    </Card>
  );
}

/** The Status tab: is the site answering, when was it last deployed, how far behind the design system is it. */
function StatusSections({ project, titles }: { project: ProjectEntry; titles: string[] }) {
  const health = healthOf(project);
  const auth = authBadge(project.auth);
  const compliance = complianceBadge(project.compliance);
  const { overall, packages } = project.designSystem;
  const entries = Object.values(packages);
  const currentCount = entries.filter((p) => p.state === 'current').length;
  const deployed = new Date(project.builtAt);
  return (
    <>
      <PageMenu titles={titles} />
      <Section title={SECTION.health}>
        <div className="grid gap-stack-sm md:grid-cols-3">
          <StatusCard title="Reachability" note={health.checkedAt ? `Checked ${health.checkedAt} when the manifest was fetched. Not a live monitor.` : 'Made when the manifest is fetched.'}>
            <div><Badge tone={health.tone}>{health.label}</Badge></div>
            <p className="m-0 text-body-sm text-text-primary">{health.detail}</p>
          </StatusCard>
          <StatusCard title="Last deploy" note="From the manifest the project built on that deploy.">
            <p className="m-0 text-heading-sm tabular-nums text-text-primary">{day(project.builtAt)}</p>
            <p className="m-0 text-body-sm text-text-secondary tabular-nums">
              {Number.isNaN(deployed.getTime()) ? '' : `${deployed.toISOString().slice(11, 16)} UTC`}{project.commit ? ` - commit ${project.commit.slice(0, 7)}` : ''}
            </p>
          </StatusCard>
          <StatusCard title="Design system" note="Installed versions against the versions in the design system repository.">
            <div><Badge tone={driftTone[overall]}>{driftLabel[overall]}</Badge></div>
            <p className="m-0 text-body-sm text-text-primary tabular-nums">{entries.length ? `${currentCount} of ${entries.length} packages current` : 'No @pongpakbn/* package installed yet'}</p>
          </StatusCard>
          {auth && (
            <StatusCard title="Sign-in" note="Reported in the project's manifest.">
              <div><Badge tone={auth.tone}>{auth.label}</Badge></div>
              <p className="m-0 text-body-sm text-text-primary tabular-nums">
                {project.auth?.packageVersion ? `@pongpakbn/auth ${project.auth.packageVersion}` : 'No @pongpakbn/auth version reported'}
              </p>
            </StatusCard>
          )}
          {compliance && (
            <StatusCard title="Compliance" note="Automated lint, theme and no-emoji signals from the manifest.">
              <div><Badge tone={compliance.tone}>{compliance.label}</Badge></div>
              <p className="m-0 text-body-sm text-text-primary tabular-nums">
                {[
                  project.compliance?.eslintPlugin !== undefined ? `ESLint: ${project.compliance.eslintPlugin ? 'on' : 'off'}` : null,
                  project.compliance?.stylelintConfig !== undefined ? `Stylelint: ${project.compliance.stylelintConfig ? 'on' : 'off'}` : null,
                  project.compliance?.strictTheme !== undefined ? `Strict theme: ${project.compliance.strictTheme ? 'yes' : 'no'}` : null,
                ].filter(Boolean).join(' · ') || 'No breakdown reported'}
              </p>
            </StatusCard>
          )}
        </div>
        <p className="m-0 text-caption text-text-secondary">Last sync {day(project.lastSuccessAt)}.</p>
        {project.lastError && <p role="status" className="m-0 text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>}
      </Section>

      <Section title={SECTION.designSystem}>
        <DriftTable project={project} />
      </Section>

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
    </>
  );
}

/** The Maintain tab: how to start on the project and keep it running. */
function MaintainSections({ project, titles }: { project: ProjectEntry; titles: string[] }) {
  const info = project.project;
  if (!info) {
    return (
      <Alert tone="info" title="No project information yet">
        This project's manifest has no project block. Add one to wds-workspace.config.json (see docs/architecture/11-workspace-registry.md, 11.14).
      </Alert>
    );
  }
  return (
    <>
      <PageMenu titles={titles} />

      {info.gettingStarted && info.gettingStarted.length > 0 && (
        <Section title={SECTION.gettingStarted}>
          <ol lang={info.lang} className="m-0 flex list-decimal flex-col gap-stack-xs ps-inset-lg text-body-md">
            {info.gettingStarted.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
        </Section>
      )}

      {info.notes && info.notes.length > 0 && (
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

      {info.commands && info.commands.length > 0 && (
        <Section title={SECTION.commands} note="From the scripts in package.json, read at build time.">
          <div className="overflow-x-auto">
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
          </div>
        </Section>
      )}

      {info.stack && info.stack.length > 0 && (
        <Section title={SECTION.stack} note="Declared versions from package.json, read at build time.">
          <ul className="m-0 flex list-none flex-wrap gap-inline-xs p-0">
            {info.stack.map((s) => <li key={s.name}><Badge tone="neutral">{s.name} {s.version}</Badge></li>)}
          </ul>
        </Section>
      )}

      {info.environments && info.environments.length > 0 && (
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

      {info.envVars && info.envVars.length > 0 && (
        <Section title={SECTION.envVars} note="Names only, from .env.example. Values are never published here.">
          <div className="overflow-x-auto">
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
          </div>
        </Section>
      )}

      {info.docs && info.docs.length > 0 && (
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
    </>
  );
}

/** One project's page: a header, then Status (is it up, when deployed, how far behind) and Maintain (how to start and keep it running). Read-only. */
export function ProjectDetail({ project }: { project: ProjectEntry | undefined }) {
  if (!project) return <Alert tone="warning" title="Project not found in the registry data">Run npm run registry:sync to regenerate this page.</Alert>;
  const info = project.project;
  const health = healthOf(project);
  const auth = authBadge(project.auth);
  const compliance = complianceBadge(project.compliance);
  const { overall } = project.designSystem;

  // Which sections exist decides each tab's "On this page" menu and which hash opens which tab, so a menu never links to a section that is not there.
  const statusTitles = [SECTION.health, SECTION.designSystem, project.pages.length ? SECTION.pages : null].filter((s): s is string => s !== null);
  const maintainTitles = [
    info?.gettingStarted?.length ? SECTION.gettingStarted : null,
    info?.notes?.length ? SECTION.notes : null,
    info?.commands?.length ? SECTION.commands : null,
    info?.stack?.length ? SECTION.stack : null,
    info?.environments?.length ? SECTION.environments : null,
    info?.envVars?.length ? SECTION.envVars : null,
    info?.docs?.length ? SECTION.docs : null,
  ].filter((s): s is string => s !== null);

  return (
    <div className="flex flex-col gap-stack-lg" data-testid={`project-detail-${project.id}`}>
      <header className="flex flex-col gap-stack-sm">
        <div className="flex flex-wrap items-center gap-inline-md">
          <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="lg" />
          <h1 className="m-0 text-heading-md text-text-primary">{project.name}</h1>
          {project.status === 'deprecated' && <Badge tone="warning">Deprecated</Badge>}
          <Badge tone={health.tone}>{health.label}</Badge>
          <Badge tone={driftTone[overall]}>Design system: {driftLabel[overall]}</Badge>
          {auth && <Badge tone={auth.tone}>Sign-in: {auth.label}</Badge>}
          {compliance && <Badge tone={compliance.tone}>{compliance.label}</Badge>}
        </div>
        <p lang={info?.summary ? info.lang : undefined} className="m-0 max-w-prose text-body-md text-text-primary">{info?.summary ?? project.description}</p>
        <LinkList links={project.links} />
      </header>

      <ProjectTabs
        status={<StatusSections project={project} titles={statusTitles} />}
        maintain={<MaintainSections project={project} titles={maintainTitles} />}
        statusIds={statusTitles.map(sectionId)}
        maintainIds={maintainTitles.map(sectionId)}
      />
    </div>
  );
}
