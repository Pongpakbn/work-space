'use client';
import { useRef, useState, type FormEvent } from 'react';
import { Alert, Button, Field, Input, Inline, Stack } from '@pongpakbn/ui';
import type { AuthFieldErrorKey, AuthFormErrorKey } from '../core/types.js';
import { validateIdentifier, validateRequiredPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField, type AuthFormBaseProps } from './action-types.js';

export interface LoginFormProps extends AuthFormBaseProps {
  forgotHref?: string;
  registerHref?: string;
  onSuccess?(): void;
}

export function LoginForm({ project, mark, action, unavailable, forgotHref = '/forgot-password', registerHref = '/register', onSuccess }: LoginFormProps) {
  const { t } = useAuthI18n();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'identifier' | 'password', AuthFieldErrorKey>>>({});
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>(unavailable ? 'auth.error.unavailable' : undefined);
  const [referenceCode, setReferenceCode] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  const validate = () => ({
    identifier: validateIdentifier(identifier),
    password: validateRequiredPassword(password),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const errors = validate();
    setFieldErrors(errors);
    const invalid = (Object.keys(errors) as Array<keyof typeof errors>).filter((key) => errors[key]);
    if (invalid.length > 0) {
      if (invalid.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else focusField(invalid[0] === 'identifier' ? 'signin-identifier' : 'signin-password');
      return;
    }
    if (unavailable) {
      setFormError('auth.error.unavailable');
      return;
    }
    setSubmitting(true);
    setFormError(undefined);
    setReferenceCode(undefined);
    const result = await action({ identifier: identifier.trim(), password });
    if (result.ok) {
      onSuccess?.();
      return;
    }
    setSubmitting(false);
    if (result.fieldErrors) setFieldErrors(result.fieldErrors as typeof errors);
    if (result.referenceCode) setReferenceCode(result.referenceCode);
    if (result.error) {
      setFormError(result.error);
      if (result.error === 'auth.error.signIn.invalid') {
        setPassword('');
        requestAnimationFrame(() => focusField('signin-password'));
      }
    }
  };

  const errors = (Object.keys(fieldErrors) as Array<keyof typeof fieldErrors>).filter((key) => fieldErrors[key]);

  return (
    <AuthCard
      title={t('auth.signIn.title')}
      description={t('auth.signIn.description')}
      before={project ? <ProjectContext project={project} mark={mark} /> : null}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
        <ErrorSummary
          ref={summary}
          items={errors.map((key) => ({
            id: key === 'identifier' ? 'signin-identifier' : 'signin-password',
            label: key === 'identifier' ? t('auth.signIn.identifier.label') : t('auth.signIn.password.label'),
          }))}
        />
        {formError && (
          <Alert tone={formError === 'auth.error.unavailable' ? 'warning' : formError === 'auth.error.rateLimited' ? 'warning' : 'danger'} title={t(`${formError}.title`)} role="alert">
            {t(`${formError}.body`)}
            {referenceCode && <span className="ms-inline-sm">({referenceCode})</span>}
          </Alert>
        )}
        <Field id="signin-identifier" label={t('auth.signIn.identifier.label')} hint={t('auth.signIn.identifier.hint')} error={fieldErrors.identifier ? t(fieldErrors.identifier) : undefined} required markOptional>
          <Input
            id="signin-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            size="lg"
            value={identifier}
            readOnly={submitting}
            onChange={(event) => setIdentifier(event.target.value)}
          />
        </Field>
        <Stack gap="sm">
          <PasswordField
            id="signin-password"
            name="password"
            label={t('auth.signIn.password.label')}
            autoComplete="current-password"
            value={password}
            readOnly={submitting}
            error={fieldErrors.password ? t(fieldErrors.password) : undefined}
            onChange={setPassword}
          />
          <Inline justify="end">
            <Button variant="link" asChild>
              <a href={forgotHref}>{t('auth.signIn.forgot')}</a>
            </Button>
          </Inline>
        </Stack>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting} loadingLabel={t('auth.signIn.submitting')}>
          {t('auth.signIn.submit')}
        </Button>
        <p className="m-0 text-body-sm text-text-secondary">
          {t('auth.signIn.noAccount')}{' '}
          <Button variant="link" asChild>
            <a href={registerHref}>{t('auth.signIn.registerLink')}</a>
          </Button>
        </p>
      </form>
    </AuthCard>
  );
}
