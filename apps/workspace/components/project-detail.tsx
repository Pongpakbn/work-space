import type { ReactNode } from 'react';
import Link from 'next/link';
import { Alert, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { CopyButton } from './copy-button';
import { DriftTable, authBadge, complianceBadge, day, driftLabel, driftTone } from './parts';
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

const th = 'px-inset-md py-inset-sm text-start font-normal text-text-secondary';
const td = 'px-inset-md py-inset-sm';
const rowCls = 'border-t border-border-subtle hover:bg-background-subtle';

const SPAN: Record<number, string> = { 2: 'md:col-span-2', 3: 'md:col-span-3', 6: 'md:col-span-6' };
/** Spans on a 6-column grid so the last row is always full: 3 cards fill a row, 4 make 2x2, 5 make 3 + 2, 1 or 2 fill the row. */
function spanFor(index: number, total: number): string {
  if (total === 4) return SPAN[3]!;
  const lastRow = total % 3 || 3;
  const inLast = index >= total - lastRow;
  return SPAN[inLast ? 6 / lastRow : 2]!;
}

function StatusCard({ title, note, children, className = '' }: { title: string; note: string; children: ReactNode; className?: string }) {
  return (
    <Card variant="outlined" padding="sm" className={className}>
      <CardHeader>
        <CardTitle as="h3" className="text-label-md text-text-secondary">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
      <CardDescription className="text-caption">{note}</CardDescription>
    </Card>
  );
}

/** The Status tab: is the site answering, when was it last deployed, how far behind the design system is it. */
function StatusSections({ project }: { project: ProjectEntry }) {
  const health = healthOf(project);
  const auth = authBadge(project.auth);
  const compliance = complianceBadge(project.compliance);
  const { overall, packages } = project.designSystem;
  const entries = Object.values(packages);
  const currentCount = entries.filter((p) => p.state === 'current').length;
  const deployed = new Date(project.builtAt);
  const cards: { title: string; note: string; body: ReactNode }[] = [
    {
      title: 'Reachability',
      note: health.checkedAt ? `Checked ${health.checkedAt} when the manifest was fetched. Not a live monitor.` : 'Made when the manifest is fetched.',
      body: (<><div><Badge tone={health.tone} emphasis="tint">{health.label}</Badge></div><p className="m-0 text-body-sm text-text-primary">{health.detail}</p></>),
    },
    {
      title: 'Last deploy',
      note: 'From the manifest the project built on that deploy.',
      body: (
        <>
          <p className="m-0 text-heading-sm tabular-nums text-text-primary">{day(project.builtAt)}</p>
          <p className="m-0 text-body-sm text-text-secondary tabular-nums">
            {Number.isNaN(deployed.getTime()) ? '' : `${deployed.toISOString().slice(11, 16)} UTC`}{project.commit ? ` - commit ${project.commit.slice(0, 7)}` : ''}
          </p>
        </>
      ),
    },
    {
      title: 'Design system',
      note: 'Installed versions against the versions in the design system repository.',
      body: (<><div><Badge tone={driftTone[overall]} emphasis="tint">{driftLabel[overall]}</Badge></div><p className="m-0 text-body-sm text-text-primary tabular-nums">{entries.length ? `${currentCount} of ${entries.length} packages current` : 'No @pongpakbn/* package installed yet'}</p></>),
    },
    ...(auth ? [{
      title: 'Sign-in',
      note: "Reported in the project's manifest.",
      body: (<><div><Badge tone={auth.tone} emphasis="tint">{auth.label}</Badge></div><p className="m-0 text-body-sm text-text-primary tabular-nums">{project.auth?.packageVersion ? `@pongpakbn/auth ${project.auth.packageVersion}` : 'No @pongpakbn/auth version reported'}</p></>),
    }] : []),
    ...(compliance ? [{
      title: 'Compliance',
      note: 'Automated lint, theme and no-emoji signals from the manifest.',
      body: (
        <>
          <div><Badge tone={compliance.tone} emphasis="tint">{compliance.label}</Badge></div>
          <p className="m-0 text-body-sm text-text-primary tabular-nums">
            {[
              project.compliance?.eslintPlugin !== undefined ? `ESLint: ${project.compliance.eslintPlugin ? 'on' : 'off'}` : null,
              project.compliance?.stylelintConfig !== undefined ? `Stylelint: ${project.compliance.stylelintConfig ? 'on' : 'off'}` : null,
              project.compliance?.strictTheme !== undefined ? `Strict theme: ${project.compliance.strictTheme ? 'yes' : 'no'}` : null,
            ].filter(Boolean).join(' · ') || 'No breakdown reported'}
          </p>
        </>
      ),
    }] : []),
  ];
  return (
    <>
      <Section title={SECTION.health}>
        <div className="grid gap-stack-sm md:grid-cols-6">
          {cards.map((c, i) => <StatusCard key={c.title} title={c.title} note={c.note} className={spanFor(i, cards.length)}>{c.body}</StatusCard>)}
        </div>
        <p className="m-0 text-caption text-text-secondary">Last sync {day(project.lastSuccessAt)}.</p>
        {project.lastError && <p role="status" className="m-0 text-caption text-feedback-warning-foreground">Latest sync failed, showing the last good copy: {project.lastError}</p>}
      </Section>

      <Section title={SECTION.designSystem}>
        <DriftTable project={project} />
      </Section>

      {project.pages.length > 0 && (
        <Section title={SECTION.pages}>
          <ul className="m-0 grid list-none gap-stack-sm p-0 sm:grid-cols-2 lg:grid-cols-3">
            {project.pages.map((page) => (
              <li key={page.id}>
                <a
                  className="wds-focus-ring flex items-center justify-between gap-inline-md rounded-container-sm border border-border-subtle bg-surface-card px-inset-md py-inset-sm no-underline transition-colors hover:border-border-strong hover:bg-background-subtle"
                  href={new URL(page.path, project.links.app).href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-label-md text-text-primary">{page.title}</span>
                    <span className="truncate font-(family-name:--wds-typography-family-mono) text-caption text-text-secondary">{page.path}</span>
                  </span>
                  <ExternalLinkIcon size="sm" aria-hidden="true" className="shrink-0 text-text-secondary" />
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

/** The Maintain tab: how to start on the project and keep it running. */
function MaintainSections({ project }: { project: ProjectEntry }) {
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
          <Card variant="outlined" padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <caption className="sr-only">{project.name}: commands</caption>
                <thead><tr className="bg-background-subtle"><th scope="col" className={th}>Script</th><th scope="col" className={th}>Runs</th><th scope="col" className={`${th} w-0`}><span className="sr-only">Copy</span></th></tr></thead>
                <tbody>
                  {info.commands.map((c) => (
                    <tr key={c.name} className={rowCls}>
                      <th scope="row" className={`${td} text-start font-normal`}><code>npm run {c.name}</code></th>
                      <td className={td}><code>{c.command}</code></td>
                      <td className={td}><CopyButton text={`npm run ${c.name}`} label={`Copy npm run ${c.name}`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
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
                {e.url && <a className="wds-focus-ring inline-flex items-center gap-inline-xs rounded-control-sm text-text-link hover:underline" href={e.url} target="_blank" rel="noreferrer">{e.url.replace(/^https:\/\//, '')}<ExternalLinkIcon size="sm" aria-hidden="true" /></a>}
                {e.notes && <span lang={info.lang} className="text-body-sm text-text-secondary">{e.notes}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {info.envVars && info.envVars.length > 0 && (
        <Section title={SECTION.envVars} note="Names only, from .env.example. Values are never published here.">
          <Card variant="outlined" padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <caption className="sr-only">{project.name}: environment variable names</caption>
                <thead><tr className="bg-background-subtle"><th scope="col" className={th}>Name</th><th scope="col" className={th}>Note</th><th scope="col" className={`${th} w-0`}><span className="sr-only">Copy</span></th></tr></thead>
                <tbody>
                  {info.envVars.map((v) => (
                    <tr key={v.name} className={rowCls}>
                      <th scope="row" className={`${td} text-start font-normal`}><code>{v.name}</code></th>
                      <td lang={info.lang} className={`${td} text-text-secondary`}>{v.note ?? ''}</td>
                      <td className={td}><CopyButton text={v.name} label={`Copy ${v.name}`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </Section>
      )}

      {info.docs && info.docs.length > 0 && (
        <Section title={SECTION.docs} note="Links open the repository, which may be private.">
          <ul className="m-0 flex list-none flex-col gap-stack-xs p-0 text-body-md">
            {info.docs.map((d) => (
              <li key={d.path} className="flex flex-wrap items-baseline gap-x-inline-sm">
                {d.url
                  ? <a className="wds-focus-ring inline-flex items-center gap-inline-xs rounded-control-sm text-text-link hover:underline" href={d.url} target="_blank" rel="noreferrer">{d.title}<ExternalLinkIcon size="sm" aria-hidden="true" /></a>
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

  const actions: [string, string | undefined, string][] = [['Open App', project.links.app, 'App'], ['Repository', project.links.repo, 'Repository'], ['Docs', project.links.docs, 'Docs']];
  return (
    <div className="flex flex-col gap-stack-lg" data-testid={`project-detail-${project.id}`}>
      <header className="flex flex-col gap-stack-md">
        <nav aria-label="Breadcrumb">
          <ol className="m-0 flex list-none items-center gap-inline-xs p-0 text-body-sm text-text-secondary">
            <li><Link href="/" className="wds-focus-ring rounded-control-sm text-text-secondary hover:text-text-primary hover:underline">Projects</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-text-primary">{project.name}</li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-stack-md">
          <div className="flex min-w-0 items-start gap-inline-md">
            <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="lg" />
            <div className="flex min-w-0 flex-col gap-stack-xs">
              <div className="flex flex-wrap items-center gap-inline-sm">
                <h1 className="m-0 text-heading-md text-text-primary">{project.name}</h1>
                {project.status === 'deprecated' && <Badge tone="warning" emphasis="tint">Deprecated</Badge>}
              </div>
              <p lang={info?.summary ? info.lang : undefined} className="m-0 max-w-prose text-body-md text-text-secondary">{info?.summary ?? project.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-inline-sm">
            {actions.filter(([, href]) => href).map(([label, href], i) => (
              <Button key={label} asChild variant={i === 0 ? 'primary' : 'secondary'} size="sm">
                <a href={href} target="_blank" rel="noreferrer">{label}<ExternalLinkIcon size="sm" aria-hidden="true" /></a>
              </Button>
            ))}
          </div>
        </div>
      </header>

      <ProjectTabs
        status={<StatusSections project={project} />}
        maintain={<MaintainSections project={project} />}
        statusTitles={statusTitles}
        maintainTitles={maintainTitles}
      />
    </div>
  );
}
