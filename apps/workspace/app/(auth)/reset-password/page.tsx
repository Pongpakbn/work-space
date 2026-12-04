import { ResetPasswordForm, AuthStatus } from '@pongpakbn/auth';
import { AlertTriangleIcon } from '@pongpakbn/icons';
import { authConfigured } from '@/lib/auth';
import { currentHubSession } from '@/lib/hub';
import { readAuthLang, t } from '@/lib/lang';
import { resetAction } from '../actions';

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? params.next : undefined;
  const session = await currentHubSession();

  if (!session) {
    const lang = await readAuthLang();
    return (
      <AuthStatus
        icon={<AlertTriangleIcon size="lg" />}
        tone="warning"
        title={t(lang, 'auth.linkInvalid.title')}
        body={t(lang, 'auth.linkInvalid.body.reset')}
        hint={t(lang, 'auth.linkInvalid.hint.sameBrowser')}
        actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/forgot-password">{t(lang, 'auth.linkInvalid.requestNew')}</a>}
      />
    );
  }

  return <ResetPasswordForm action={resetAction.bind(null, { next })} unavailable={!authConfigured} continueHref="/" />;
}
