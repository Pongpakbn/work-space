'use client';
import { useRef, useState, type FormEvent } from 'react';
import { Alert, Button, LoadingState, Stack } from '@pongpakbn/ui';
import { CheckCircleIcon } from '@pongpakbn/icons';
import type { AuthFieldErrorKey, AuthFormErrorKey } from '../core/types.js';
import { PASSWORD_MAX, PASSWORD_MIN, validateConfirmPassword, validateNewPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField, type AuthFormBaseProps } from './action-types.js';

export interface ResetPasswordFormProps extends AuthFormBaseProps {
  /** The host is still validating the email link. */
  checking?: boolean;
  continueHref?: string;
  onSuccess?(): void;
}

export function ResetPasswordForm({ project, mark, action, unavailable, checking = false, continueHref = '/', onSuccess }: ResetPasswordFormProps) {
  const { t } = useAuthI18n();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'password' | 'confirmPassword', AuthFieldErrorKey>>>({});
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>(unavailable ? 'auth.error.unavailable' : undefined);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  const validate = () => ({
    password: validateNewPassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const errors = validate();
    setFieldErrors(errors);
    const invalid = (Object.keys(errors) as Array<keyof typeof errors>).filter((key) => errors[key]);
    if (invalid.length > 0) {
      if (invalid.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else focusField(invalid[0] === 'password' ? 'reset-password' : 'reset-password-confirm');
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
      result = await action({ password, confirmPassword });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'digest' in error && String((error as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) {
        throw error;
      }
      setSubmitting(false);
      setFormError('auth.error.network');
      return;
    }
    if (result.ok) {
      setSubmitting(false);
      setDone(true);
      onSuccess?.();
      return;
    }
    setSubmitting(false);
    if (result.fieldErrors) {
      setFieldErrors(result.fieldErrors as typeof errors);
      const invalidServer = (Object.keys(result.fieldErrors) as Array<'password' | 'confirmPassword'>).filter((key) => result.fieldErrors?.[key]);
      if (invalidServer.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else if (invalidServer[0]) focusField(invalidServer[0] === 'password' ? 'reset-password' : 'reset-password-confirm');
    }
    if (result.error) setFormError(result.error);
    else if (!result.fieldErrors || Object.values(result.fieldErrors).every((v) => !v)) setFormError('auth.error.generic');
  };

  if (checking) {
    return (
      <AuthCard title={t('auth.reset.title')}>
        <LoadingState label={t('auth.reset.checking')} delayMs={300} />
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title={t('auth.reset.success.title')} icon={<CheckCircleIcon size="lg" />} iconTone="success" focusTitle>
        <p className="m-0 text-body-md text-text-secondary">{t('auth.reset.success.body')}</p>
        <Button variant="primary" size="lg" fullWidth asChild>
          <a href={continueHref}>{project ? t('auth.reset.success.continue', { project: project.name }) : t('auth.reset.success.continueWorkspace')}</a>
        </Button>
      </AuthCard>
    );
  }

  const errors = (Object.keys(fieldErrors) as Array<keyof typeof fieldErrors>).filter((key) => fieldErrors[key]);
  const labels = { password: t('auth.reset.password.label'), confirmPassword: t('auth.reset.confirm.label') };

  return (
    <AuthCard title={t('auth.reset.title')} description={t('auth.reset.description', { min: PASSWORD_MIN })} before={project ? <ProjectContext project={project} mark={mark} /> : null}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
        <ErrorSummary ref={summary} items={errors.map((key) => ({ id: key === 'password' ? 'reset-password' : 'reset-password-confirm', label: labels[key] }))} />
        {formError && <Alert tone={formError === 'auth.error.unavailable' ? 'warning' : 'danger'} title={t(`${formError}.title`)} role="alert">{t(`${formError}.body`)}</Alert>}
        <Stack gap="md">
          <PasswordField id="reset-password" name="password" label={labels.password} autoComplete="new-password" value={password} readOnly={submitting} error={fieldErrors.password ? t(fieldErrors.password, { min: PASSWORD_MIN, max: PASSWORD_MAX }) : undefined} onChange={setPassword} />
          <PasswordField id="reset-password-confirm" name="confirmPassword" label={labels.confirmPassword} autoComplete="new-password" value={confirmPassword} readOnly={submitting} error={fieldErrors.confirmPassword ? t(fieldErrors.confirmPassword) : undefined} onChange={setConfirmPassword} />
        </Stack>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting} loadingLabel={t('auth.reset.submitting')}>
          {t('auth.reset.submit')}
        </Button>
      </form>
    </AuthCard>
  );
}
