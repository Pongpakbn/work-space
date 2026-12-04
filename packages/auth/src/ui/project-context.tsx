'use client';
import type { ReactNode } from 'react';
import { Inline, Stack } from '@pongpakbn/ui';
import type { AuthProjectContext } from '../core/types.js';
import { useAuthI18n } from '../i18n/provider.js';

export interface ProjectContextProps {
  project: AuthProjectContext;
  /** The hub passes its ProjectMark; the package never depends on app code. */
  mark?: ReactNode;
}

/** "Continue to <project>" plus the registered host. Never renders anything from the URL. */
export function ProjectContext({ project, mark }: ProjectContextProps) {
  const { t } = useAuthI18n();
  return (
    <Inline gap="sm" align="center" className="rounded-container-sm border border-border-subtle p-inset-sm">
      {mark && <span aria-hidden="true" className="inline-flex shrink-0">{mark}</span>}
      <Stack gap="xs" className="min-w-0">
        <p className="m-0 text-label-md text-text-primary">
          {t('auth.common.context.continueTo', { project: '' })}
          <span lang="en" translate="no">{project.name}</span>
        </p>
        <p className="m-0 text-caption text-text-secondary" lang="en" dir="ltr" style={{ overflowWrap: 'anywhere' }}>
          {project.host}
        </p>
      </Stack>
    </Inline>
  );
}
