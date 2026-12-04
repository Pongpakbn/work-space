import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthI18nProvider } from '../i18n/provider.js';
import { AccountPage } from './account-page.js';

const user = { id: 'u1', username: 'max.b', displayName: 'Max', email: 'max@example.test' };
const projects = [
  { id: 'vaultessed', name: 'Vaultessed', host: 'vaultessed.example.test', href: 'https://vaultessed.example.test', access: 'open' as const },
  { id: 'riphsa', name: 'RiPhSa', host: 'riphsa.example.test', href: 'https://riphsa.example.test', access: 'member' as const },
];

function setup(overrides: Partial<Parameters<typeof AccountPage>[0]> = {}) {
  const saveProfile = vi.fn(async () => ({ ok: true as const }));
  const changePassword = vi.fn(async () => ({ ok: true as const }));
  render(
    <AuthI18nProvider lang="en" persist={false}>
      <AccountPage user={user} projects={projects} saveProfile={saveProfile} changePassword={changePassword} {...overrides} />
    </AuthI18nProvider>,
  );
  return { saveProfile, changePassword };
}

describe('AccountPage', () => {
  it('shows the read-only username and email as text and lists projects with access badges', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'My account' })).toBeInTheDocument();
    expect(screen.getByText('max.b')).toBeInTheDocument();
    expect(screen.getByText('max@example.test')).toBeInTheDocument();
    expect(screen.getByText('Open to every account')).toBeInTheDocument();
    expect(screen.getByText('Member')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Vaultessed/ })).toHaveAttribute('href', 'https://vaultessed.example.test');
  });

  it('saves a trimmed display name and announces it', async () => {
    const { saveProfile } = setup();
    const input = screen.getByLabelText('Display name');
    await userEvent.clear(input);
    await userEvent.type(input, '  Maxine ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(saveProfile).toHaveBeenCalledWith({ displayName: 'Maxine' }));
    expect(await screen.findByText('Saved')).toHaveAttribute('role', 'status');
  });

  it('rejects an empty display name without calling the action', async () => {
    const { saveProfile } = setup();
    await userEvent.clear(screen.getByLabelText('Display name'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter the name you want to show.')).toBeInTheDocument();
    expect(saveProfile).not.toHaveBeenCalled();
  });

  it('validates the password form locally, then clears the fields on success', async () => {
    const { changePassword } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(changePassword).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Current password'), 'old-password-1');
    await userEvent.type(screen.getByLabelText('New password'), 'a-long-new-password');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'a-long-new-password');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    await waitFor(() => expect(changePassword).toHaveBeenCalledWith({ currentPassword: 'old-password-1', password: 'a-long-new-password', confirmPassword: 'a-long-new-password' }));
    expect(await screen.findByText('Password changed')).toBeInTheDocument();
    expect(screen.getByLabelText('New password')).toHaveValue('');
  });

  it('shows the wrong-current-password error from the server on that field', async () => {
    setup({ changePassword: async () => ({ ok: false, fieldErrors: { currentPassword: 'auth.error.password.wrongCurrent' } }) });
    await userEvent.type(screen.getByLabelText('Current password'), 'bad-password-x');
    await userEvent.type(screen.getByLabelText('New password'), 'a-long-new-password');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'a-long-new-password');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('That is not your current password.')).toBeInTheDocument();
  });
});
