'use client';
import { useEffect, useState } from 'react';
import { Button, LoadingState } from '@pongpakbn/ui';
import { useAuthI18n } from '../i18n/provider.js';
import type { AuthProjectContext } from '../core/types.js';
import { AuthCard } from './auth-card.js';
import { ProjectContext } from './project-context.js';

export interface ContinueToProjectProps {
  project: AuthProjectContext;
  /** Server-built, allow-listed callback URL. Never built from the query string in the browser. */
  callbackUrl: string;
  mark?: React.ReactNode;
}

export function ContinueToProject({ project, callbackUrl, mark }: ContinueToProjectProps) {
  const { t } = useAuthI18n();
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowManual(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthCard title={t('auth.handoff.title', { project: project.name })} focusTitle before={<ProjectContext project={project} mark={mark} />}>
      <LoadingState label={t('auth.handoff.status', { project: project.name })} delayMs={0} />
      {showManual && (
        <>
          <p className="m-0 text-body-sm text-text-secondary">{t('auth.handoff.manual')}</p>
          <Button variant="secondary" size="lg" fullWidth asChild>
            <a href={callbackUrl}>{t('auth.handoff.continue')}</a>
          </Button>
        </>
      )}
    </AuthCard>
  );
}
