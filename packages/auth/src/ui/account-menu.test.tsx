import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthI18nProvider } from '../i18n/provider.js';
import { AccountMenu } from './account-menu.js';

const user = { displayName: 'Max', email: 'max@example.test' };

function renderMenu(avatarSrc?: string) {
  render(
    <AuthI18nProvider lang="en" persist={false}>
      <AccountMenu user={user} avatarSrc={avatarSrc} compact />
    </AuthI18nProvider>,
  );
  return screen.getByRole('button', { name: 'Account, Max' });
}

describe('AccountMenu avatar', () => {
  it('shows the chosen cat as a decorative image beside the accessible name', () => {
    const trigger = renderMenu('/cat-avatars/cat-calico.webp');
    const image = trigger.querySelector('img');
    expect(image).toHaveAttribute('src', '/cat-avatars/cat-calico.webp');
    expect(image).toHaveAttribute('alt', '');
  });

  it('keeps the person icon when no avatar is chosen', () => {
    const trigger = renderMenu();
    expect(trigger.querySelector('img')).toBeNull();
    expect(trigger.querySelector('svg')).not.toBeNull();
  });
});

describe('AccountMenu items', () => {
  it('opens with the account item and the sign-out item without a Slot error', async () => {
    render(
      <AuthI18nProvider lang="en" persist={false}>
        <AccountMenu user={user} accountHref="https://hub.example.test/account" />
      </AuthI18nProvider>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: /Max/ }));
    expect(await screen.findByRole('menuitem', { name: /Workspace account/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Sign out/ })).toBeInTheDocument();
  });
});
