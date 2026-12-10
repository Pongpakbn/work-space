import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthI18nProvider } from '../i18n/provider.js';
import { AccountPage } from './account-page.js';

const user = { id: 'u1', username: 'max.b', displayName: 'Max', email: 'max@example.test' };
const projects = [
  { id: 'vaultessed', name: 'Vaultessed', host: 'vaultessed.example.test', href: 'https://vaultessed.example.test', access: 'open' as const },
  { id: 'riphsa', name: 'RiPhSa', host: 'riphsa.example.test', href: 'https://riphsa.example.test', access: 'member' as const },
];

const avatars = [
  { id: 'ginger', name: 'Marmalade', src: '/cat-avatars/cat-ginger.webp' },
  { id: 'calico', name: 'Peaches', src: '/cat-avatars/cat-calico.webp' },
];

function setup(overrides: Partial<Parameters<typeof AccountPage>[0]> = {}) {
  const saveProfile = vi.fn(async () => ({ ok: true as const }));
  const changePassword = vi.fn(async () => ({ ok: true as const }));
  const deleteAccount = vi.fn(async () => ({ ok: true as const }));
  const onDeleted = vi.fn();
  render(
    <AuthI18nProvider lang="en" persist={false}>
      <AccountPage user={user} projects={projects} avatars={avatars} saveProfile={saveProfile} changePassword={changePassword} deleteAccount={deleteAccount} onDeleted={onDeleted} {...overrides} />
    </AuthI18nProvider>,
  );
  return { saveProfile, changePassword, deleteAccount, onDeleted };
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
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-slot', 'alert'));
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

  it('lets the user pick a cat and saves the choice', async () => {
    const { saveProfile } = setup({ user: { ...user, avatar: 'ginger' } });
    expect(screen.getByRole('radio', { name: /Marmalade/ })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /Peaches/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(saveProfile).toHaveBeenCalledWith({ displayName: 'Max', avatar: 'calico' }));
  });

  it('hides the avatar picker when no avatars are provided', () => {
    setup({ avatars: undefined });
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('keeps Delete disabled until the typed email matches and a password is entered, then deletes', async () => {
    const { deleteAccount } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Delete account permanently' }));
    const dialog = await screen.findByRole('dialog');
    const remove = within(dialog).getByRole('button', { name: 'Delete account' });
    expect(remove).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('Account email'), '  MAX@example.test ');
    await userEvent.type(within(dialog).getByLabelText('Password'), 'old-password-1');
    expect(remove).toBeEnabled();
    await userEvent.click(remove);
    await waitFor(() => expect(deleteAccount).toHaveBeenCalledWith({ email: 'max@example.test', password: 'old-password-1' }));
  });

  it('shows the wrong-password error inside the modal and keeps it open', async () => {
    setup({ deleteAccount: async () => ({ ok: false, fieldErrors: { password: 'auth.error.password.wrongCurrent' } }) });
    await userEvent.click(screen.getByRole('button', { name: 'Delete account permanently' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Account email'), 'max@example.test');
    await userEvent.type(within(dialog).getByLabelText('Password'), 'bad-password-x');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));
    expect(await within(dialog).findByText('That is not your current password.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('interpolates min/max password length errors and recovers when actions reject', async () => {
    setup({
      saveProfile: async () => { throw new Error('offline'); },
      deleteAccount: async () => { throw new Error('offline'); },
    });
    await userEvent.type(screen.getByLabelText('Current password'), 'old-password-1');
    await userEvent.type(screen.getByLabelText('New password'), 'short');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText("Couldn't reach the server")).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete account permanently' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Account email'), 'max@example.test');
    await userEvent.type(within(dialog).getByLabelText('Password'), 'old-password-1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));
    expect(await within(dialog).findByText(/The account could not be deleted/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled();
  });
});
