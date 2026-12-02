import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { ColorCatProfileDemo } from '@/components/color-cat-profile-demo';

describe('shared cat-avatar gallery', () => {
  it('uses the shared package assets for all eight choices and the default preview', () => {
    render(<ColorCatProfileDemo />);
    const choices = within(screen.getByRole('group', { name: 'เลือกแมว' })).getAllByRole('button');
    expect(choices).toHaveLength(8);
    const preview = within(screen.getByTestId('cat-avatar-preview')).getByRole('img');
    expect(preview).toHaveAttribute('data-slot', 'cat-avatar');
    expect(preview).toHaveAttribute('data-cat-avatar', 'ginger');
    expect(preview).toHaveAttribute('src', '/cat-avatars/cat-ginger.webp');
  });

  it('updates the real component, profile sample and usage example when selecting another cat, size and background', async () => {
    render(<ColorCatProfileDemo />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Peaches สามสี' }));
    await user.click(screen.getByRole('button', { name: '64 px' }));
    await user.click(screen.getByRole('button', { name: 'เขียวอ่อน' }));
    const preview = within(screen.getByTestId('cat-avatar-preview')).getByRole('img');
    expect(preview).toHaveAttribute('src', '/cat-avatars/cat-calico.webp');
    expect(preview).toHaveAttribute('width', '64');
    expect(preview).toHaveStyle({ backgroundColor: '#E6ECE5' });
    expect(screen.getByRole('button', { name: 'Peaches สามสี' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/<CatAvatar cat="calico" size="lg" background="sage"/)).toBeInTheDocument();
  });

  it('keeps the chooser accessible', async () => {
    const { container } = render(<ColorCatProfileDemo />);
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
});
