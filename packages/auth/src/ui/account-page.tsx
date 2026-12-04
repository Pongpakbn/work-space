'use client';
// The hub account page: profile, password, projects and global sign-out. A narrow settings page, not an
// AuthCard. Server work comes in as actions so Storybook and tests pass stubs.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Alert, Badge, Button, Card, Field, Input, List, ListItem, Stack } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import type { AuthFieldErrorKey, AuthFormErrorKey, AuthUser } from '../core/types.js';
import { validateConfirmPassword, validateDisplayName, validateNewPassword, validateRequiredPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { SignOutButton } from './sign-out-button.js';
import { focusField, type AuthActionResult } from './action-types.js';

export interface AccountProject {
  id: string;
  name: string;
  host: string;
  href: string;
  /** `open`: every account may enter. `member`: the account has been granted access. */
  access: 'open' | 'member';
  mark?: ReactNode;
}

export interface AccountPageProps {
  user: AuthUser;
  projects: readonly AccountProject[];
  saveProfile(input: { displayName: string }): Promise<AuthActionResult>;
  changePassword(input: { currentPassword: string; password: string; confirmPassword: string }): Promise<AuthActionResult>;
  logoutUrl?: string;
}

function Section({ title, titleId, children }: { title: string; titleId: string; children: ReactNode }) {
  return (
    <section aria-labelledby={titleId}>
      <Card variant="outlined" padding="none">
        <div className="p-inset-md sm:p-inset-lg">
          <Stack gap="lg">
            <h2 id={titleId} className="m-0 text-heading-sm text-text-primary">{title}</h2>
            {children}
          </Stack>
        </div>
      </Card>
    </section>
  );
}

function ProfileSection({ user, saveProfile }: Pick<AccountPageProps, 'user' | 'saveProfile'>) {
  const { t } = useAuthI18n();
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [error, setError] = useState<AuthFieldErrorKey | undefined>();
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaved(false);
    const invalid = validateDisplayName(displayName);
    setError(invalid);
    if (invalid) {
      focusField('account-display-name');
      return;
    }
    setSaving(true);
    setFormError(undefined);
    const result = await saveProfile({ displayName: displayName.trim() });
    setSaving(false);
    if (result.ok) {
      setSaved(true);
      return;
    }
    if (result.fieldErrors?.displayName) setError(result.fieldErrors.displayName);
    else setFormError(result.error ?? 'auth.error.generic');
  };

  return (
    <Section title={t('auth.account.profile.title')} titleId="account-profile">
      <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
        {formError && <Alert tone="danger" title={t(`${formError}.title`)} role="alert">{t(`${formError}.body`)}</Alert>}
        <Field id="account-display-name" label={t('auth.account.displayName.label')} error={error ? t(error) : undefined}>
          <Input id="account-display-name" name="displayName" autoComplete="name" size="lg" value={displayName} readOnly={saving} onChange={(e) => { setDisplayName(e.target.value); setSaved(false); }} />
        </Field>
        <dl className="m-0 grid gap-stack-md sm:grid-cols-2">
          {user.username && (
            <div>
              <dt className="text-label-md text-text-secondary">{t('auth.account.username.label')}</dt>
              <dd className="m-0 text-body-md text-text-primary" lang="en" translate="no">{user.username}</dd>
              <dd className="m-0 text-caption text-text-secondary">{t('auth.account.username.hint')}</dd>
            </div>
          )}
          {user.email && (
            <div>
              <dt className="text-label-md text-text-secondary">{t('auth.account.email.label')}</dt>
              <dd className="m-0 text-body-md text-text-primary" style={{ overflowWrap: 'anywhere' }}>{user.email}</dd>
            </div>
          )}
        </dl>
        <div className="flex flex-col gap-stack-sm sm:flex-row sm:items-center sm:justify-end">
          <p role="status" className="m-0 text-body-sm text-text-secondary">{saved ? t('auth.account.saved') : ''}</p>
          <Button type="submit" variant="primary" loading={saving} loadingLabel={t('auth.account.saving')}>{t('auth.account.save')}</Button>
        </div>
      </form>
    </Section>
  );
}

type PasswordKey = 'currentPassword' | 'password' | 'confirmPassword';

function PasswordSection({ changePassword }: Pick<AccountPageProps, 'changePassword'>) {
  const { t } = useAuthI18n();
  const [values, setValues] = useState<Record<PasswordKey, string>>({ currentPassword: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Partial<Record<PasswordKey, AuthFieldErrorKey>>>({});
  const [formError, setFormError] = useState<AuthFormErrorKey | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  const ids: Record<PasswordKey, string> = { currentPassword: 'account-current-password', password: 'account-new-password', confirmPassword: 'account-confirm-password' };
  const labels: Record<PasswordKey, string> = { currentPassword: t('auth.account.password.current'), password: t('auth.account.password.new'), confirmPassword: t('auth.account.password.confirm') };
  const set = (key: PasswordKey) => (value: string) => { setValues((current) => ({ ...current, [key]: value })); setDone(false); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setDone(false);
    const next: Partial<Record<PasswordKey, AuthFieldErrorKey>> = {
      currentPassword: validateRequiredPassword(values.currentPassword),
      password: validateNewPassword(values.password) ?? (values.password === values.currentPassword ? 'auth.error.password.same' : undefined),
      confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
    };
    setErrors(next);
    const invalid = (Object.keys(next) as PasswordKey[]).filter((key) => next[key]);
    if (invalid.length > 0) {
      if (invalid.length >= 2) requestAnimationFrame(() => summary.current?.focus());
      else focusField(ids[invalid[0]]);
      return;
    }
    setSubmitting(true);
    setFormError(undefined);
    const result = await changePassword(values);
    setSubmitting(false);
    if (result.ok) {
      setValues({ currentPassword: '', password: '', confirmPassword: '' });
      setDone(true);
      return;
    }
    if (result.fieldErrors) {
      setErrors(result.fieldErrors as typeof next);
      const first = (Object.keys(result.fieldErrors) as PasswordKey[]).find((key) => result.fieldErrors?.[key]);
      if (first) focusField(ids[first]);
    } else setFormError(result.error ?? 'auth.error.generic');
  };

  const shown = (Object.keys(errors) as PasswordKey[]).filter((key) => errors[key]);

  return (
    <Section title={t('auth.account.password.title')} titleId="account-password">
      <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
        <ErrorSummary ref={summary} items={shown.map((key) => ({ id: ids[key], label: labels[key] }))} />
        {formError && <Alert tone="danger" title={t(`${formError}.title`)} role="alert">{t(`${formError}.body`)}</Alert>}
        <Stack gap="md">
          {(['currentPassword', 'password', 'confirmPassword'] as const).map((key) => (
            <PasswordField key={key} id={ids[key]} name={key} label={labels[key]} autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'} value={values[key]} readOnly={submitting} error={errors[key] ? t(errors[key] as string) : undefined} onChange={set(key)} />
          ))}
        </Stack>
        <div className="flex flex-col gap-stack-sm sm:flex-row sm:items-center sm:justify-end">
          <p role="status" className="m-0 text-body-sm text-text-secondary">{done ? t('auth.account.password.done') : ''}</p>
          <Button type="submit" variant="primary" loading={submitting} loadingLabel={t('auth.account.password.submitting')}>{t('auth.account.password.submit')}</Button>
        </div>
      </form>
    </Section>
  );
}

export function AccountPage({ user, projects, saveProfile, changePassword, logoutUrl }: AccountPageProps) {
  const { t } = useAuthI18n();
  return (
    <Stack gap="lg">
      <h1 className="m-0 text-heading-lg text-text-primary">{t('auth.account.title')}</h1>
      <ProfileSection user={user} saveProfile={saveProfile} />
      <PasswordSection changePassword={changePassword} />
      <Section title={t('auth.account.projects.title')} titleId="account-projects">
        <List divided>
          {projects.map((project) => (
            <ListItem
              key={project.id}
              href={project.href}
              leading={project.mark}
              title={<span lang="en" translate="no">{project.name}</span>}
              description={<span lang="en" dir="ltr">{project.host}</span>}
              meta={
                <span className="inline-flex items-center gap-inline-sm">
                  <Badge tone="neutral">{t(project.access === 'open' ? 'auth.account.projects.open' : 'auth.account.projects.member')}</Badge>
                  <ExternalLinkIcon size="sm" aria-hidden="true" />
                </span>
              }
            />
          ))}
        </List>
      </Section>
      <Section title={t('auth.account.signIn.title')} titleId="account-sign-in">
        <p className="m-0 text-body-md text-text-secondary">{t('auth.account.signIn.description')}</p>
        <div>
          <SignOutButton logoutUrl={logoutUrl} />
        </div>
      </Section>
    </Stack>
  );
}
