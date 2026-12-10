import { AuthStatus, SignedOutNotice } from '@pongpakbn/auth';
import { CheckCircleIcon } from '@pongpakbn/icons';
import { readAuthLang, t } from '@/lib/lang';
import { findReturnProject } from '@pongpakbn/auth/hub';
import { authClients, hubAuth } from '@/lib/auth';

export default async function LoggedOutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  if (params.deleted === '1') {
    const lang = await readAuthLang();
    return <AuthStatus icon={<CheckCircleIcon size="lg" />} tone="success" title={t(lang, 'auth.account.deleted.title')} body={t(lang, 'auth.account.deleted.body')} actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/">{t(lang, 'auth.common.goToWorkspace')}</a>} />;
  }
  const returnOrigin = typeof params.return === 'string' ? params.return : undefined;
  const project = returnOrigin ? findReturnProject(returnOrigin, authClients, { allowLocalhost: hubAuth?.allowLocalhost }) : null;

  return <SignedOutNotice returnProject={project} accessTokenMinutes={hubAuth?.accessTokenMinutes ?? 10} signInHref="/login/" resetHref="/forgot-password/" />;
}
