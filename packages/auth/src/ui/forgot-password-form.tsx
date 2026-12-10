'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input } from '@pongpakbn/ui';
import { ArrowLeftIcon, MailIcon } from '@pongpakbn/icons';
import type { AuthFormErrorKey } from '../core/types.js';
import { validateEmail } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ProjectContext } from './project-context.js';
import { focusField, type AuthFormBaseProps } from './action-types.js';

export interface ForgotPasswordFormProps extends AuthFormBaseProps {
  backHref?: string;
  signInHref?: string;
}

export function ForgotPasswordForm({ project, mark, action, unavailable, backHref = '/login', signInHref = '/login' }: ForgotPasswordFormProps) {
  const { t } = useAuthI18n();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>(unavailable ? 'auth.error.unavailable' : undefined);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (submitting) return;
    const validation = validateEmail(email);
    if (validation) {
      setError(t(validation));
      focusField('forgot-email');
      return;
    }
    if (unavailable) {
      setFormError('auth.error.unavailable');
      return;
    }
    setSubmitting(true);
    setFormError(undefined);
    let result: Awaited<ReturnType<typeof action>>;
    try {
      result = await action({ email: email.trim().toLowerCase() });
    } catch {
      setSubmitting(false);
      setFormError('auth.error.network');
      return;
    }
    setSubmitting(false);
    if (result.ok) {
      setSent(true);
      setCooldown(60);
      setResent(false);
    } else {
      setFormError(result.error ?? 'auth.error.generic');
    }
  };

  const resend = async () => {
    if (cooldown > 0 || submitting) return;
    setSubmitting(true);
    setFormError(undefined);
    let result: Awaited<ReturnType<typeof action>>;
    try {
      result = await action({ email: email.trim().toLowerCase() });
    } catch {
      setSubmitting(false);
      setResent(false);
      setFormError('auth.error.network');
      return;
    }
    setSubmitting(false);
    if (result.ok) {
      setCooldown(60);
      setResent(true);
    } else {
      setResent(false);
      setFormError(result.error ?? 'auth.error.generic');
    }
  };

  if (sent) {
    return (
      <AuthCard title={t('auth.common.checkEmail.title')} icon={<MailIcon size="lg" />} focusTitle>
        <p className="m-0 text-body-md text-text-primary" lang="en" dir="ltr" style={{ overflowWrap: 'anywhere' }}>{email.trim()}</p>
        <p className="m-0 text-body-md text-text-secondary">{t('auth.forgot.sent.body', { email: email.trim() })}</p>
        <p className="m-0 text-body-sm text-text-secondary">{t('auth.forgot.sent.hint')}</p>
        {formError && <Alert tone={formError === 'auth.error.unavailable' ? 'warning' : 'danger'} title={t(`${formError}.title`)} role="alert">{t(`${formError}.body`)}</Alert>}
        {resent && <Alert tone="success" title={t('auth.forgot.sent.resent')} role="status" />}
        <Button variant="secondary" size="lg" fullWidth onClick={resend} disabled={cooldown > 0} loading={submitting} loadingLabel={t('auth.forgot.submitting')}>
          {cooldown > 0 ? t('auth.common.resendCooldown', { seconds: cooldown }) : t('auth.forgot.sent.resend')}
        </Button>
        <Button variant="link" onClick={() => { setSent(false); setCooldown(0); setFormError(undefined); requestAnimationFrame(() => inputRef.current?.focus()); }}>
          {t('auth.forgot.sent.differentEmail')}
        </Button>
        <Button variant="link" asChild><a href={signInHref}>{t('auth.common.backToSignIn')}</a></Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('auth.forgot.title')} description={t('auth.forgot.description')} before={project ? <ProjectContext project={project} mark={mark} /> : null}>
      <form noValidate onSubmit={send} className="flex flex-col gap-stack-lg">
        {formError && <Alert tone={formError === 'auth.error.unavailable' ? 'warning' : 'danger'} title={t(`${formError}.title`)} role="alert">{t(`${formError}.body`)}</Alert>}
        <Field id="forgot-email" label={t('auth.forgot.email.label')} error={error} required markOptional>
          <Input
            ref={inputRef}
            id="forgot-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            size="lg"
            value={email}
            readOnly={submitting}
            onChange={(event) => { setEmail(event.target.value); setError(undefined); }}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting} loadingLabel={t('auth.forgot.submitting')}>
          {t('auth.forgot.submit')}
        </Button>
        <Button variant="link" asChild iconStart={<ArrowLeftIcon size="sm" />}>
          <a href={backHref}>{t('auth.common.backToSignIn')}</a>
        </Button>
      </form>
    </AuthCard>
  );
}
