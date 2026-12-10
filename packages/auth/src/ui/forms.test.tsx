import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthI18nProvider, useAuthI18n } from '../i18n/provider.js';
import { AvatarGrid } from './avatar-grid.js';
import { ForgotPasswordForm } from './forgot-password-form.js';
import { LoginForm } from './login-form.js';
import { RegisterForm } from './register-form.js';
import { ResetPasswordForm } from './reset-password-form.js';

const avatars = [
  { id: 'ginger', name: 'Marmalade', src: '/cat-avatars/cat-ginger.webp' },
  { id: 'calico', name: 'Peaches', src: '/cat-avatars/cat-calico.webp' },
];

describe('AvatarGrid keyboard guards', () => {
  it('ignores arrow keys when disabled or empty', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<AvatarGrid legend="Picture" avatars={avatars} value="ginger" onValueChange={onValueChange} disabled />);
    const group = screen.getByRole('radiogroup', { name: 'Picture' });
    group.focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();

    rerender(<AvatarGrid legend="Picture" avatars={[]} value="" onValueChange={onValueChange} />);
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('ForgotPasswordForm', () => {
  it('restores focus to the email input on "Use a different email" and handles rejected actions', async () => {
    const action = vi.fn()
      .mockResolvedValueOnce({ ok: true })
      .mockRejectedValueOnce(new Error('offline'));
    render(
      <AuthI18nProvider lang="en" persist={false}>
        <ForgotPasswordForm action={action} />
      </AuthI18nProvider>,
    );
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/Email you signed up with/), 'max@example.test');
    await u.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Use a different email' }));
    const emailInput = await screen.findByLabelText(/Email you signed up with/);
    await waitFor(() => expect(emailInput).toHaveFocus());

    await u.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server");
  });
});

describe('RegisterForm, ResetPasswordForm & LoginForm resilience', () => {
  it('interpolates {min} in RegisterForm password validation and catches action rejection', async () => {
    const action = vi.fn(async () => { throw new Error('network'); });
    render(
      <AuthI18nProvider lang="en" persist={false}>
        <RegisterForm action={action} />
      </AuthI18nProvider>,
    );
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/^Username/), 'max.b');
    await u.type(screen.getByLabelText(/^Display name/), 'Max');
    await u.type(screen.getByLabelText(/^Email/), 'max@example.test');
    await u.type(screen.getByLabelText(/^Password/), 'short');
    await u.type(screen.getByLabelText(/^Confirm password/), 'short');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();

    await u.clear(screen.getByLabelText(/^Password/));
    await u.clear(screen.getByLabelText(/^Confirm password/));
    await u.type(screen.getByLabelText(/^Password/), 'a-long-password');
    await u.type(screen.getByLabelText(/^Confirm password/), 'a-long-password');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server");
  });

  it('interpolates {min} in ResetPasswordForm and catches action rejection', async () => {
    const action = vi.fn(async () => { throw new Error('network'); });
    render(
      <AuthI18nProvider lang="en" persist={false}>
        <ResetPasswordForm action={action} />
      </AuthI18nProvider>,
    );
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/^New password/), '1234');
    await u.type(screen.getByLabelText(/^Confirm new password/), '1234');
    await u.click(screen.getByRole('button', { name: 'Save new password' }));
    await waitFor(() => expect(document.getElementById('reset-password-error')).toHaveTextContent('Use at least 8 characters.'));

    await u.clear(screen.getByLabelText(/^New password/));
    await u.clear(screen.getByLabelText(/^Confirm new password/));
    await u.type(screen.getByLabelText(/^New password/), 'a-long-password');
    await u.type(screen.getByLabelText(/^Confirm new password/), 'a-long-password');
    await u.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server");
  });

  it('recovers when LoginForm action rejects', async () => {
    render(
      <AuthI18nProvider lang="en" persist={false}>
        <LoginForm action={async () => { throw new Error('network'); }} />
      </AuthI18nProvider>,
    );
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/^Username or email/), 'max.b');
    await u.type(screen.getByLabelText(/^Password/), 'password-123');
    await u.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server");
  });
});

describe('AuthI18nProvider', () => {
  function Probe() {
    const { lang } = useAuthI18n();
    return <span data-testid="lang">{lang}</span>;
  }

  it('syncs when lang prop updates and restores document.documentElement.lang on unmount', () => {
    document.documentElement.lang = 'fr';
    const { rerender, unmount } = render(<AuthI18nProvider lang="en" persist={false}><Probe /></AuthI18nProvider>);
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(document.documentElement.lang).toBe('en');

    rerender(<AuthI18nProvider lang="th" persist={false}><Probe /></AuthI18nProvider>);
    expect(screen.getByTestId('lang')).toHaveTextContent('th');
    expect(document.documentElement.lang).toBe('th');

    unmount();
    expect(document.documentElement.lang).toBe('fr');
  });
});
