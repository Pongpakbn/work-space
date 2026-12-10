'use client';
import { useState } from 'react';
import { Alert, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@pongpakbn/ui';
import { ChevronDownIcon, ExternalLinkIcon, LogOutIcon, UserIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { signOut } from '../browser/token.js';

export interface AccountMenuProps {
  user: { displayName?: string; username?: string; email?: string };
  /** Public URL of the user's chosen avatar; the person icon is used when absent. */
  avatarSrc?: string;
  accountHref?: string;
  logoutUrl?: string;
  compact?: boolean;
}

export function AccountMenu({ user, avatarSrc, accountHref, logoutUrl = '/auth/logout', compact = false }: AccountMenuProps) {
  const { t } = useAuthI18n();
  const [failed, setFailed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const name = user.displayName ?? user.username ?? user.email ?? '';
  const triggerLabel = compact || !name ? t('auth.accountMenu.label', { name: name || t('auth.common.workspaceName') }) : undefined;

  const handleSignOut = () => {
    if (signingOut) return;
    setSigningOut(true);
    setFailed(false);
    signOut({ logoutUrl })
      .then((ok) => {
        if (!ok) {
          setSigningOut(false);
          setFailed(true);
        }
      })
      .catch(() => {
        setSigningOut(false);
        setFailed(true);
      });
  };

  return (
    <div className="flex flex-col items-end gap-stack-xs">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" iconStart={avatarSrc ? <img src={avatarSrc} alt="" width={24} height={24} className="size-icon-lg rounded-pill" /> : <UserIcon size="sm" />} iconEnd={compact ? undefined : <ChevronDownIcon size="sm" />} aria-label={triggerLabel}>
            {compact ? '' : name}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <span className="block text-text-primary">{name}</span>
            {user.email && <span className="block text-caption text-text-secondary" lang="en" dir="ltr">{user.email}</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {accountHref && (
            // No asChild: the item renders icon and label as several children, which a Slot rejects.
            <DropdownMenuItem icon={<ExternalLinkIcon size="sm" />} onSelect={() => window.location.assign(accountHref)}>
              {t('auth.accountMenu.account')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={signingOut} icon={<LogOutIcon size="sm" />} onSelect={handleSignOut}>
            <span className="flex flex-col">
              <span>{signingOut ? t('auth.logout.submitting') : t('auth.accountMenu.signOut')}</span>
              <span className="text-caption text-text-secondary">{t('auth.accountMenu.signOutHint')}</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {failed && <Alert tone="danger" title={t('auth.error.network.title')} role="alert">{t('auth.error.network.body')}</Alert>}
    </div>
  );
}
