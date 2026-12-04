'use client';
// One layout for every auth screen: a narrow card, the Workspace mark, a language switch and a theme
// toggle. Built only from @pongpakbn/ui components and token utilities.
import { useEffect, useState, type ReactNode } from 'react';
import { Container, Inline, SegmentedControl, IconButton } from '@pongpakbn/ui';
import { MoonIcon, SunIcon } from '@pongpakbn/icons';
import { AuthI18nProvider, useAuthI18n } from '../i18n/provider.js';
import type { AuthLang } from '../core/types.js';

export interface AuthLayoutProps {
  children: ReactNode;
  lang?: AuthLang;
  /** Screen title for document.title; omit on a page that sets its own metadata. */
  title?: string;
  /** Hide the language switch when a host app renders its own. */
  showLanguage?: boolean;
  /** `card` is the narrow sign-in card; `page` is the settings width used by the account page. */
  width?: 'card' | 'page';
}

function WorkspaceMark() {
  return (
    <span className="inline-flex items-center gap-inline-sm">
      <span aria-hidden="true" className="inline-flex size-control-sm items-center justify-center rounded-control-sm bg-action-primary-default text-label-md text-action-primary-foreground">
        W
      </span>
      <span className="text-heading-sm text-text-primary" lang="en" translate="no">
        Workspace
      </span>
    </span>
  );
}

function ThemeToggle() {
  const { t } = useAuthI18n();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    document.cookie = `wds-theme=${next}; path=/; max-age=31536000; samesite=lax`;
    setDark(!dark);
  };

  return (
    <IconButton
      size="sm"
      variant="ghost"
      label={t('auth.common.theme.dark')}
      pressed={dark}
      icon={dark ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
      onClick={toggle}
    />
  );
}

function LanguageSwitch() {
  const { lang, setLang, t } = useAuthI18n();
  return (
    <SegmentedControl
      size="sm"
      variant="subtle"
      aria-label={t('auth.common.language.label')}
      value={lang}
      onValueChange={(value) => setLang(value as AuthLang)}
      options={[
        { value: 'th', label: <span lang="th">ไทย</span> },
        { value: 'en', label: <span lang="en">English</span> },
      ]}
    />
  );
}

function AuthFrame({ children, title, showLanguage, width }: { children: ReactNode; title?: string; showLanguage: boolean; width: 'card' | 'page' }) {
  const { t } = useAuthI18n();

  useEffect(() => {
    if (title) document.title = t('auth.common.pageTitle', { screen: title });
  }, [title, t]);

  return (
    <div className="flex min-h-svh flex-col bg-background-canvas text-text-primary">
      <header className="border-b border-border-subtle py-inset-sm">
        <Container width="content">
          <Inline justify="between" gap="sm">
            <WorkspaceMark />
            <Inline gap="sm" justify="end">
              {showLanguage && <LanguageSwitch />}
              <ThemeToggle />
            </Inline>
          </Inline>
        </Container>
      </header>
      <main id="main" className={width === 'page' ? 'flex flex-1 flex-col px-layout-gutter py-layout-section' : 'flex flex-1 flex-col px-layout-gutter pb-layout-section pt-layout-section md:items-center md:justify-center md:py-layout-section'}>
        <div className={width === 'page' ? 'w-full max-w-(--wds-size-container-prose) md:mx-auto' : 'w-full max-w-(--wds-size-dialog-sm) md:mx-auto'}>{children}</div>
      </main>
    </div>
  );
}

export function AuthLayout({ children, lang = 'th', title, showLanguage = true, width = 'card' }: AuthLayoutProps) {
  return (
    <AuthI18nProvider lang={lang}>
      <AuthFrame title={title} showLanguage={showLanguage} width={width}>{children}</AuthFrame>
    </AuthI18nProvider>
  );
}
