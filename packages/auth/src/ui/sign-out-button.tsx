'use client';
import { useState } from 'react';
import { Alert, Button } from '@pongpakbn/ui';
import { LogOutIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { signOut } from '../browser/token.js';

export interface SignOutButtonProps {
  logoutUrl?: string;
  variant?: 'secondary' | 'ghost';
  fullWidth?: boolean;
}

export function SignOutButton({ logoutUrl = '/auth/logout', variant = 'secondary', fullWidth = false }: SignOutButtonProps) {
  const { t } = useAuthI18n();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const run = async () => {
    setLoading(true);
    setFailed(false);
    const ok = await signOut({ logoutUrl });
    if (!ok) {
      setLoading(false);
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-stack-sm">
      <Button variant={variant} iconStart={<LogOutIcon size="sm" />} loading={loading} loadingLabel={t('auth.logout.submitting')} fullWidth={fullWidth} onClick={run}>
        {t('auth.accountMenu.signOut')}
      </Button>
      {failed && <Alert tone="danger" title={t('auth.error.network.title')} role="alert">{t('auth.error.network.body')}</Alert>}
    </div>
  );
}
