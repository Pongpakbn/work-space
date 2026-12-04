'use client';
import { Alert, Button, Stack } from '@pongpakbn/ui';
import { LogOutIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';

export interface SignedOutNoticeProps {
  /** Only when `return` exactly matched a registered origin. */
  returnProject?: { name: string; origin: string } | null;
  accessTokenMinutes?: number;
  signInHref?: string;
  resetHref?: string;
}

export function SignedOutNotice({ returnProject, accessTokenMinutes, signInHref = '/login', resetHref = '/forgot-password' }: SignedOutNoticeProps) {
  const { t } = useAuthI18n();
  return (
    <AuthCard title={t('auth.signedOut.title')} icon={<LogOutIcon size="lg" />} focusTitle>
      <p className="m-0 text-body-md text-text-secondary">{t('auth.signedOut.body')}</p>
      <p className="m-0 text-body-sm text-text-secondary">
        {typeof accessTokenMinutes === 'number' ? t('auth.signedOut.delay', { minutes: accessTokenMinutes }) : t('auth.signedOut.delayUnknown')}
      </p>
      <Stack gap="sm">
        <Button variant="primary" size="lg" fullWidth asChild><a href={signInHref}>{t('auth.common.signInAgain')}</a></Button>
        {returnProject && (
          <Button variant="secondary" size="lg" fullWidth asChild>
            <a href={returnProject.origin}>{t('auth.signedOut.backTo', { project: returnProject.name })}</a>
          </Button>
        )}
      </Stack>
      <Alert tone="info" title={t('auth.signedOut.hint')} action={<Button variant="link" asChild><a href={resetHref}>{t('auth.signedOut.resetLink')}</a></Button>} />
    </AuthCard>
  );
}
