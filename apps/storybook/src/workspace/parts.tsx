import { Badge } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import type { ProjectEntry } from './types';

export const driftLabel = { current: 'Current', behind: 'Behind', outdated: 'Outdated', unknown: 'Unknown' } as const;
export const driftTone = { current: 'success', behind: 'warning', outdated: 'danger', unknown: 'neutral' } as const;

const linkLabels: [keyof ProjectEntry['links'], string][] = [['app', 'App'], ['storybook', 'Storybook'], ['docs', 'Docs'], ['repo', 'Repository']];
export const day = (iso: string) => iso.slice(0, 10);

/** Storybook's story id for a sidebar title, e.g. "Workspace/Projects/Vaultessed" -> workspace-projects-vaultessed. */
export const detailHref = (name: string) =>
  `/?path=/docs/workspace-projects-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}--docs`;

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
  return (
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
  );
}
