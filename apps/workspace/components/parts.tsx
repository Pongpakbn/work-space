import { Badge } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import type { ProjectAuthInfo, ProjectComplianceInfo, ProjectEntry } from '../lib/types';

export const driftLabel = { current: 'Current', behind: 'Behind', outdated: 'Outdated', unknown: 'Unknown', none: 'Not adopted' } as const;
export const driftTone = { current: 'success', behind: 'warning', outdated: 'danger', unknown: 'neutral', none: 'neutral' } as const;

export function authBadge(auth: ProjectAuthInfo | null | undefined): { tone: 'success' | 'warning' | 'danger'; label: string } | null {
  if (!auth) return null;
  if (auth.provider === 'workspace') return { tone: 'success', label: 'Workspace SSO' };
  if (auth.provider === 'custom') return { tone: 'warning', label: 'Custom' };
  return { tone: 'danger', label: 'Missing' };
}

export function complianceBadge(compliance: ProjectComplianceInfo | null | undefined): { tone: 'success' | 'warning' | 'danger'; label: string } | null {
  if (!compliance) return null;
  const emojiViolations = compliance.emojiViolations ?? 0;
  const lintOk = compliance.eslintPlugin !== false && compliance.stylelintConfig !== false && compliance.strictTheme !== false;
  if (emojiViolations > 0) return { tone: 'danger', label: `Emoji violations (${emojiViolations})` };
  if (!lintOk) return { tone: 'warning', label: 'Compliance issues' };
  const allows = compliance.wdsAllowCount ?? 0;
  return { tone: 'success', label: allows > 0 ? `Compliant (${allows} allow)` : 'Compliant' };
}

const linkLabels: [keyof ProjectEntry['links'], string][] = [['app', 'App'], ['storybook', 'Storybook'], ['docs', 'Docs'], ['repo', 'Repository']];
export const day = (iso: string) => iso.slice(0, 10);

/** Where a project's page lives (static export, trailing slash). */
export const projectHref = (id: string) => `/projects/${id}/`;

export function LinkList({ links }: { links: ProjectEntry['links'] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0 text-body-sm">
      {linkLabels.filter(([key]) => links[key]).map(([key, label]) => (
        <li key={key}>
          <a className="inline-flex items-center gap-inline-xs text-text-link underline" href={links[key]} target="_blank" rel="noreferrer">
            {label}
            <ExternalLinkIcon size="sm" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function DriftTable({ project }: { project: ProjectEntry }) {
  if (Object.keys(project.designSystem.packages).length === 0) {
    return <p className="m-0 text-body-sm text-text-secondary">No <code>@pongpakbn/*</code> package is installed yet: this project has not adopted the design system.</p>;
  }
  return (
    <div className="overflow-x-auto">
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
          {Object.entries(project.designSystem.packages).map(([name, p]) => (
            <tr key={name} className="border-t border-border-subtle">
              <th scope="row" className="py-inset-xs text-start font-normal">{name}</th>
              <td className="py-inset-xs tabular-nums">{p.installed}</td>
              <td className="py-inset-xs tabular-nums">{p.current ?? 'none'}</td>
              <td className="py-inset-xs"><Badge tone={driftTone[p.state]}>{driftLabel[p.state]}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
