import { AuthStatus } from '@pongpakbn/auth';
import { AlertTriangleIcon, LockIcon } from '@pongpakbn/icons';
import { readAuthLang, t } from '@/lib/lang';

type Reason = 'session' | 'reset' | 'confirm' | 'blocked';

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const reason = (typeof params.reason === 'string' ? params.reason : 'session') as Reason;
  const lang = await readAuthLang();

  if (reason === 'blocked') {
    return (
      <AuthStatus
        icon={<LockIcon size="lg" />}
        tone="danger"
        title={t(lang, 'auth.redirectBlocked.title')}
        body={t(lang, 'auth.redirectBlocked.body')}
        hint={t(lang, 'auth.redirectBlocked.hint')}
        actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/login">{t(lang, 'auth.redirectBlocked.signIn')}</a>}
      />
    );
  }

  const bodyKey = reason === 'reset' ? 'auth.linkInvalid.body.reset' : reason === 'confirm' ? 'auth.linkInvalid.body.confirm' : 'auth.linkInvalid.body.session';

  return (
    <AuthStatus
      icon={<AlertTriangleIcon size="lg" />}
      tone="warning"
      title={t(lang, 'auth.linkInvalid.title')}
      body={t(lang, bodyKey)}
      hint={t(lang, 'auth.linkInvalid.hint.sameBrowser')}
      actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/login">{t(lang, 'auth.common.signInAgain')}</a>}
    />
  );
}
