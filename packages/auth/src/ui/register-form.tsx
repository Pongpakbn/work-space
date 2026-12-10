'use client';
import { useRef, useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input, Stack } from '@pongpakbn/ui';
import { MailIcon } from '@pongpakbn/icons';
import type { AuthFieldErrorKey, AuthFormErrorKey } from '../core/types.js';
import { PASSWORD_MAX, PASSWORD_MIN, validateConfirmPassword, validateDisplayName, validateEmail, validateNewPassword, validateUsername } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField, type AuthFormBaseProps } from './action-types.js';

type FieldName = 'username' | 'displayName' | 'email' | 'password' | 'confirmPassword';

export interface RegisterFormProps extends AuthFormBaseProps {
  signInHref?: string;
  onSuccess?(): void;
}

const ids: Record<FieldName, string> = {
  username: 'register-username',
  displayName: 'register-display-name',
  email: 'register-email',
  password: 'register-password',
  confirmPassword: 'register-password-confirm',
};

export function RegisterForm({ project, mark, action, unavailable, signInHref = '/login', onSuccess }: RegisterFormProps) {
  const { t } = useAuthI18n();
  const [values, setValues] = useState<Record<FieldName, string>>({ username: '', displayName: '', email: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, AuthFieldErrorKey>>>({});
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>(unavailable ? 'auth.error.unavailable' : undefined);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  const validate = (): Partial<Record<FieldName, AuthFieldErrorKey>> => ({
    username: validateUsername(values.username),
    displayName: validateDisplayName(values.displayName),
    email: validateEmail(values.email),
    password: validateNewPassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  });

  const setValue = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const blur = (field: FieldName) => {
    const errors = validate();
    setFieldErrors((current) => ({ ...current, [field]: errors[field] }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const errors = validate();
    setFieldErrors(errors);
    const invalid = (Object.keys(errors) as FieldName[]).filter((key) => errors[key]);
    if (invalid.length > 0) {
      if (invalid.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else focusField(ids[invalid[0]]);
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
      result = await action({
        username: values.username.trim().toLowerCase(),
        displayName: values.displayName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'digest' in error && String((error as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) {
        throw error;
      }
      setSubmitting(false);
      setFormError('auth.error.network');
      return;
    }
    if (result.ok) {
      if (result.status === 'check-email') {
        setSubmitting(false);
        setSent(true);
        return;
      }
      onSuccess?.();
      return;
    }
    setSubmitting(false);
    if (result.fieldErrors) {
      setFieldErrors(result.fieldErrors as Partial<Record<FieldName, AuthFieldErrorKey>>);
      const invalidServer = (Object.keys(result.fieldErrors) as FieldName[]).filter((key) => result.fieldErrors?.[key]);
      if (invalidServer.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else if (invalidServer[0]) focusField(ids[invalidServer[0]]);
    }
    if (result.error) setFormError(result.error);
    else if (!result.fieldErrors || Object.values(result.fieldErrors).every((v) => !v)) setFormError('auth.error.generic');
  };

  if (sent) {
    return (
      <AuthCard title={t('auth.common.checkEmail.title')} icon={<MailIcon size="lg" />} focusTitle>
        <p className="m-0 text-body-md text-text-primary" lang="en" dir="ltr" style={{ overflowWrap: 'anywhere' }}>{values.email}</p>
        <p className="m-0 text-body-md text-text-secondary">{t('auth.register.checkEmail.body', { email: values.email })}</p>
        <p className="m-0 text-body-sm text-text-secondary">{t('auth.register.checkEmail.existing')}</p>
        <p className="m-0 text-body-sm text-text-secondary">{t('auth.common.checkEmail.spam')}</p>
        <Button variant="secondary" size="lg" fullWidth asChild>
          <a href={signInHref}>{t('auth.register.checkEmail.signIn')}</a>
        </Button>
      </AuthCard>
    );
  }

  const errors = (Object.keys(fieldErrors) as FieldName[]).filter((key) => fieldErrors[key]);
  const labels: Record<FieldName, string> = {
    username: t('auth.register.username.label'),
    displayName: t('auth.register.displayName.label'),
    email: t('auth.register.email.label'),
    password: t('auth.register.password.label'),
    confirmPassword: t('auth.register.confirm.label'),
  };

  return (
    <AuthCard title={t('auth.register.title')} description={t('auth.register.description')} before={project ? <ProjectContext project={project} mark={mark} /> : null}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
        <ErrorSummary ref={summary} items={errors.map((key) => ({ id: ids[key], label: labels[key] }))} />
        {formError && (
          <Alert tone={formError === 'auth.error.unavailable' ? 'warning' : 'danger'} title={t(`${formError}.title`)} role="alert">
            {t(`${formError}.body`)}
          </Alert>
        )}
        <p className="m-0 text-caption text-text-secondary">{t('auth.common.allRequired')}</p>
        <Stack gap="md">
          <Field id={ids.username} label={labels.username} hint={t('auth.register.username.hint')} error={fieldErrors.username ? t(fieldErrors.username) : undefined} required markOptional>
            <Input id={ids.username} name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} size="lg" value={values.username} readOnly={submitting} onChange={(event) => setValue('username', event.target.value)} onBlur={() => blur('username')} />
          </Field>
          <Field id={ids.displayName} label={labels.displayName} hint={t('auth.register.displayName.hint')} error={fieldErrors.displayName ? t(fieldErrors.displayName) : undefined} required markOptional>
            <Input id={ids.displayName} name="displayName" type="text" autoComplete="name" size="lg" value={values.displayName} readOnly={submitting} onChange={(event) => setValue('displayName', event.target.value)} onBlur={() => blur('displayName')} />
          </Field>
          <Field id={ids.email} label={labels.email} hint={t('auth.register.email.hint')} error={fieldErrors.email ? t(fieldErrors.email) : undefined} required markOptional>
            <Input id={ids.email} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} size="lg" value={values.email} readOnly={submitting} onChange={(event) => setValue('email', event.target.value)} onBlur={() => blur('email')} />
          </Field>
          <PasswordField id={ids.password} name="password" label={labels.password} autoComplete="new-password" hint={t('auth.register.password.hint', { min: PASSWORD_MIN })} value={values.password} readOnly={submitting} error={fieldErrors.password ? t(fieldErrors.password, { min: PASSWORD_MIN, max: PASSWORD_MAX }) : undefined} onChange={(value) => setValue('password', value)} onBlur={() => blur('password')} />
          <PasswordField id={ids.confirmPassword} name="confirmPassword" label={labels.confirmPassword} autoComplete="new-password" value={values.confirmPassword} readOnly={submitting} error={fieldErrors.confirmPassword ? t(fieldErrors.confirmPassword) : undefined} onChange={(value) => setValue('confirmPassword', value)} onBlur={() => blur('confirmPassword')} />
        </Stack>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting} loadingLabel={t('auth.register.submitting')}>
          {t('auth.register.submit')}
        </Button>
        <p className="m-0 text-body-sm text-text-secondary">
          {t('auth.register.haveAccount')}{' '}
          <Button variant="link" asChild><a href={signInHref}>{t('auth.register.signInLink')}</a></Button>
        </p>
      </form>
    </AuthCard>
  );
}
