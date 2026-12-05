import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AvatarPickerDialog } from './avatar-picker-dialog.js';

const avatars = [
  { id: 'ginger', name: 'Marmalade', src: '/cat-avatars/cat-ginger.webp' },
  { id: 'calico', name: 'Peaches', src: '/cat-avatars/cat-calico.webp' },
];

function setup(onSave: (avatar: string | null) => Promise<boolean>, current: string | undefined = 'ginger', lang: 'en' | 'th' = 'en') {
  const closed = vi.fn();
  function Host() {
    const [open, setOpen] = useState(true);
    return <AvatarPickerDialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) closed(); }} avatars={avatars} current={current} lang={lang} onSave={onSave} />;
  }
  render(<Host />);
  return { closed };
}

describe('AvatarPickerDialog', () => {
  it('starts on the current cat and saves another one, then closes', async () => {
    const onSave = vi.fn(async () => true);
    const { closed } = setup(onSave);
    expect(screen.getByRole('radio', { name: /Marmalade/ })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /Peaches/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('calico'));
    await waitFor(() => expect(closed).toHaveBeenCalled());
  });

  it('saves null when initials is chosen', async () => {
    const onSave = vi.fn(async () => true);
    setup(onSave);
    await userEvent.click(screen.getByRole('radio', { name: 'Initials' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(null));
  });

  it('stays open and says so when saving fails', async () => {
    const onSave = vi.fn(async () => false);
    const { closed } = setup(onSave);
    await userEvent.click(screen.getByRole('radio', { name: /Peaches/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
    expect(closed).not.toHaveBeenCalled();
  });

  it('speaks Thai without a provider', () => {
    setup(vi.fn(async () => true), undefined, 'th');
    expect(screen.getByRole('heading', { name: 'เปลี่ยนรูปโปรไฟล์' })).toBeInTheDocument();
  });
});
