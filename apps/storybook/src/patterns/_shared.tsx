// Shared helpers for pattern stories. Sample data comes from the shared fixtures, so patterns and component
// stories describe the same fictional organisation in th and en.
export { pick, useT } from '../../../../packages/ui/src/test/story-i18n.js';

import { useProjects as useAllProjects, type Project } from '../../../../packages/ui/src/test/fixtures.js';
export type { Project, Status } from '../../../../packages/ui/src/test/fixtures.js';

/** The four projects every pattern shows (the shared fixtures, packages/ui/src/test/fixtures.ts, hold more). */
export function useProjects(): Project[] {
  return useAllProjects().slice(0, 4);
}

/** Page frame used by every pattern: title, optional description and actions. */
export function PatternPage({ title, description, actions, children }: { title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-content flex-col gap-stack-lg">
      <header className="flex flex-wrap items-end justify-between gap-stack-sm">
        <div className="flex flex-col gap-stack-xs">
          <h2 className="text-heading-lg text-text-primary">{title}</h2>
          {description && <p className="text-body-md text-text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-inline-sm">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
