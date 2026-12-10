import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileDialog } from './profile-dialog.js';

const avatars = [
  { id: 'ginger', name: 'Marmalade', src: '/cat-avatars/cat-ginger.webp', description: 'ginger' },
  { id: 'calico', name: 'Peaches', src: '/cat-avatars/cat-calico.webp' },
];

function setup(onSave = vi.fn(async () => true), avatar: string = 'ginger') {
  const onOpenChange = vi.fn();
  render(<ProfileDialog open onOpenChange={onOpenChange} user={{ displayName: 'Max', avatar }} avatars={avatars} lang="en" onSave={onSave} accountHref="https://hub.example.test/account" />);
  return { onSave, onOpenChange };
}

describe('ProfileDialog', () => {
  it('links the password change to the Workspace instead of asking for it', () => {
    setup();
    expect(screen.getByRole('link', { name: /Change password in the Workspace/ })).toHaveAttribute('href', 'https://hub.example.test/account');
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  it('saves only the changed fields', async () => {
    const { onSave, onOpenChange } = setup();
    const u = userEvent.setup();
    await u.click(screen.getByRole('radio', { name: /Peaches/ }));
    await u.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ avatar: 'calico' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('saves a new name and trims it', async () => {
    const { onSave } = setup();
    const u = userEvent.setup();
    const input = screen.getByLabelText('Display name');
    await u.clear(input);
    await u.type(input, '  Mia ');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ displayName: 'Mia' }));
  });

  it('does not save an empty name', async () => {
    const { onSave } = setup();
    const u = userEvent.setup();
    await u.clear(screen.getByLabelText('Display name'));
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('closes without saving when nothing changed', async () => {
    const { onSave, onOpenChange } = setup();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('stays open and shows an error when saving fails or throws', async () => {
    const { onOpenChange } = setup(vi.fn(async () => false));
    const u = userEvent.setup();
    await u.click(screen.getByRole('radio', { name: /Peaches/ }));
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('recovers cleanly if onSave rejects and submits on Enter in the name input', async () => {
    const rejecting = vi.fn(async () => { throw new Error('network'); });
    setup(rejecting);
    const u = userEvent.setup();
    const input = screen.getByLabelText('Display name');
    await u.clear(input);
    await u.type(input, 'Mia{Enter}');
    await waitFor(() => expect(rejecting).toHaveBeenCalledWith({ displayName: 'Mia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  });

  it('focuses the display name input when validation fails', async () => {
    setup();
    const u = userEvent.setup();
    const input = screen.getByLabelText('Display name');
    await u.clear(input);
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveFocus();
  });

  it('has no initials option and starts with no card chosen for someone without a cat', () => {
    setup(undefined, '');
    expect(screen.queryByRole('radio', { name: 'Initials' })).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });
});

describe('ProfileDialog opened by the parent', () => {
  it('starts from the current profile each time the parent opens it', () => {
    const props = { onOpenChange: vi.fn(), avatars, lang: 'en' as const, onSave: vi.fn(async () => true), accountHref: 'https://hub.example.test/account' };
    const { rerender } = render(<ProfileDialog {...props} open={false} user={{}} />);
    rerender(<ProfileDialog {...props} open={false} user={{ displayName: 'Max', avatar: 'calico' }} />);
    rerender(<ProfileDialog {...props} open user={{ displayName: 'Max', avatar: 'calico' }} />);
    expect(screen.getByLabelText('Display name')).toHaveValue('Max');
    expect(screen.getByRole('radio', { name: /Peaches/ })).toBeChecked();
  });
});
