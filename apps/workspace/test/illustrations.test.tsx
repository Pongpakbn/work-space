import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as pkg from '@pongpakbn/illustrations';
import { IllustrationsGallery, importLine, importName } from '@/components/illustrations-gallery';

beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});

describe('IllustrationsGallery', () => {
  it('names the import of every illustration in the catalog after a real export', () => {
    for (const item of pkg.illustrationCatalog) expect((pkg as Record<string, unknown>)[importName(item.name)], item.name).toBeTypeOf('function');
    expect(importLine('empty-box')).toBe("import { EmptyBoxIllustration } from '@pongpakbn/illustrations'");
  });

  it('filters by category tab', async () => {
    render(<IllustrationsGallery />);
    expect(screen.getByRole('heading', { name: 'In use' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All illustrations' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'In use' }));
    expect(screen.getByRole('heading', { name: 'In use' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'All illustrations' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Illustrations' }));
    expect(screen.queryByRole('heading', { name: 'In use' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All illustrations' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Project logos' }));
    expect(screen.queryByRole('heading', { name: 'All illustrations' })).not.toBeInTheDocument();
  });

  it('searches the catalog and says when nothing matches', async () => {
    render(<IllustrationsGallery />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Search illustrations' }), 'empty-box');
    expect(screen.getByTestId('illustration-empty-box')).toBeInTheDocument();
    expect(screen.queryByTestId('illustration-no-results')).not.toBeInTheDocument();
    await userEvent.clear(screen.getByRole('textbox', { name: 'Search illustrations' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Search illustrations' }), 'zzzzzz');
    expect(screen.getByText('No assets match')).toBeInTheDocument();
  });

  it('copies the import line and switches the preview surface', async () => {
    const user = userEvent.setup();
    render(<IllustrationsGallery />);
    const card = within(screen.getByTestId('illustration-empty-box'));
    await user.click(card.getByRole('button', { name: /Copy import/ }));
    expect(await navigator.clipboard.readText()).toBe("import { EmptyBoxIllustration } from '@pongpakbn/illustrations'");
    expect(await card.findByText('Copied')).toBeInTheDocument();
    const preview = () => screen.getByTestId('illustration-empty-box').querySelector('[data-surface]')!;
    expect(preview()).toHaveAttribute('data-surface', 'canvas');
    await user.click(screen.getByRole('radio', { name: 'Inverse' }));
    expect(preview()).toHaveAttribute('data-surface', 'inverse');
  });
});
