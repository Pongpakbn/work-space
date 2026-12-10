import { redirect } from 'next/navigation';
import { AuthStatus } from '@pongpakbn/auth';
import { approveAuthorization, decideConsent, decideRedirect, denyAuthorization, getAuthorizationDetails } from '@pongpakbn/auth/hub';
import { AlertTriangleIcon, LockIcon } from '@pongpakbn/icons';
import { authClients, hubAuth } from '@/lib/auth';
import { currentHubSession } from '@/lib/hub';
import { readAuthLang, t } from '@/lib/lang';

// Auto-approval is safe on GET: an attacker-started authorization only ever delivers a code to a registered
// callback, where the project's state check fails and the attacker has no PKCE verifier. Unknown clients are
// never approved.
export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const authorizationId = typeof params.authorization_id === 'string' ? params.authorization_id : '';
  const lang = await readAuthLang();

  if (!hubAuth || !authorizationId) {
    return (
      <AuthStatus
        icon={<AlertTriangleIcon size="lg" />}
        tone="warning"
        title={t(lang, 'auth.error.unavailable.title')}
        body={t(lang, 'auth.error.unavailable.body')}
      />
    );
  }

  const session = await currentHubSession();
  if (!session) redirect(`/login/?authorization_id=${encodeURIComponent(authorizationId)}`);

  const details = await getAuthorizationDetails({ config: hubAuth, accessToken: session.accessToken, authorizationId });
  if (!details) {
    return (
      <AuthStatus
        icon={<AlertTriangleIcon size="lg" />}
        tone="danger"
        title={t(lang, 'auth.linkInvalid.title')}
        body={t(lang, 'auth.linkInvalid.body.session')}
        actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/login/">{t(lang, 'auth.common.signInAgain')}</a>}
      />
    );
  }

  // The user already approved this client: GoTrue returned the callback URL with the code. Follow it only
  // when it is exactly a registered callback; there is nothing left to deny.
  if (details.kind === 'approved') {
    const known = decideRedirect({ redirectUrl: details.redirectUrl, clients: authClients, allowLocalhost: hubAuth.allowLocalhost });
    if (known.approved) redirect(details.redirectUrl);
    return redirectBlocked(lang);
  }

  const decision = decideConsent({ clientId: details.clientId, redirectUri: details.redirectUri, clients: authClients, allowLocalhost: hubAuth.allowLocalhost });
  if (!decision.approved) {
    await denyAuthorization({ config: hubAuth, accessToken: session.accessToken, authorizationId });
    return redirectBlocked(lang);
  }

  const redirectUrl = await approveAuthorization({ config: hubAuth, accessToken: session.accessToken, authorizationId });
  if (!redirectUrl) {
    return (
      <AuthStatus
        icon={<LockIcon size="lg" />}
        tone="warning"
        title={t(lang, 'auth.error.unavailable.title')}
        body={t(lang, 'auth.error.unavailable.body')}
      />
    );
  }

  const verified = decideRedirect({ redirectUrl, clients: authClients, allowLocalhost: hubAuth.allowLocalhost });
  if (!verified.approved) return redirectBlocked(lang);

  redirect(redirectUrl);
}

function redirectBlocked(lang: Awaited<ReturnType<typeof readAuthLang>>) {
  return (
    <AuthStatus
      icon={<AlertTriangleIcon size="lg" />}
      tone="danger"
      title={t(lang, 'auth.redirectBlocked.title')}
      body={t(lang, 'auth.redirectBlocked.body')}
      hint={t(lang, 'auth.redirectBlocked.hint')}
      actions={<a className="wds-focus-ring inline-flex h-control-lg items-center justify-center rounded-control-md bg-action-primary-default px-inline-lg text-label-md text-action-primary-foreground" href="/">{t(lang, 'auth.redirectBlocked.signIn')}</a>}
    />
  );
}
