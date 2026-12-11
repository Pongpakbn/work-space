import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { AuthLayout, AUTH_BRAND } from './auth-layout.js';
import { LoginForm } from './login-form.js';

afterEach(() => {
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.brand;
});

describe('AuthLayout', () => {
  it('renders in the default brand whatever brand the page uses', () => {
    document.documentElement.dataset.brand = 'default';
    document.documentElement.dataset.theme = 'light';
    render(<AuthLayout lang="en"><p>form</p></AuthLayout>);
    const scope = screen.getByText('form').closest('[data-brand]');
    expect(AUTH_BRAND).toBe('default');
    expect(scope).toHaveAttribute('data-brand', 'default');
    expect(scope).toHaveAttribute('data-theme', 'light');
  });

  it('follows the page mode, including changes made after mount', async () => {
    document.documentElement.dataset.theme = 'dark';
    render(<AuthLayout lang="en"><p>form</p></AuthLayout>);
    const scope = () => screen.getByText('form').closest('[data-brand]');
    expect(scope()).toHaveAttribute('data-theme', 'dark');
    await act(async () => {
      document.documentElement.dataset.theme = 'light';
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(scope()).toHaveAttribute('data-theme', 'light');
  });

  it('puts the two-cat background behind card screens only, hidden from assistive tech', () => {
    const { container, unmount } = render(<AuthLayout lang="en"><p>form</p></AuthLayout>);
    const backdrop = container.querySelector('[data-slot="auth-backdrop"]');
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    expect(backdrop?.querySelector('[data-illustration="unauthorized"]')).not.toBeNull();
    expect(backdrop?.querySelector('[data-illustration="cat-yarn"]')).not.toBeNull();
    unmount();
    const page = render(<AuthLayout lang="en" width="page"><p>form</p></AuthLayout>);
    expect(page.container.querySelector('[data-slot="auth-backdrop"]')).toBeNull();
  });
});

describe('LoginForm', () => {
  it('is sign-in only: no forgot-password or sign-up links (both live inside the Workspace)', () => {
    render(<AuthLayout lang="th"><LoginForm action={async () => ({ ok: true })} /></AuthLayout>);
    expect(screen.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeInTheDocument();
    expect(screen.getByLabelText(/ชื่อผู้ใช้หรืออีเมล/)).toBeInTheDocument();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('shows the mascot clinging to the card only when given one, as decoration', () => {
    const { container, unmount } = render(<AuthLayout lang="en"><LoginForm action={async () => ({ ok: true })} mascotSrc="/cat.webp" /></AuthLayout>);
    const perch = container.querySelector('[data-slot="auth-perch"]');
    expect(perch).toHaveAttribute('src', '/cat.webp');
    expect(perch).toHaveAttribute('alt', '');
    expect(screen.queryByRole('img')).toBeNull();
    unmount();
    const plain = render(<AuthLayout lang="en"><LoginForm action={async () => ({ ok: true })} /></AuthLayout>);
    expect(plain.container.querySelector('[data-slot="auth-perch"]')).toBeNull();
  });
});

