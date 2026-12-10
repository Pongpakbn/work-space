import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { EmptyBoxIllustration, WakingCatIllustration, illustrationCatalog, illustrationCategories, illustrationNames, illustrations } from './index.js';

describe('@pongpakbn/illustrations', () => {
  it('ships every illustration and the generated file is in sync with svg/ and the catalog', () => {
    expect(illustrationNames.length).toBeGreaterThanOrEqual(6);
    expect(illustrationCatalog.map((c) => c.name)).toEqual([...illustrationNames]);
    expect(() => execFileSync(process.execPath, ['scripts/generate.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  it('sorts every illustration into a known category, and no category is empty', () => {
    const ids = illustrationCategories.map((c) => c.id);
    for (const entry of illustrationCatalog) expect(ids).toContain(entry.category);
    for (const id of ids) expect(illustrationCatalog.some((c) => c.category === id)).toBe(true);
  });

  it('every illustration is one currentColor ink with no hard-coded colour', () => {
    for (const name of illustrationNames) {
      const Art = illustrations[name];
      const { container, unmount } = render(<Art />);
      const svg = container.querySelector('svg')!;
      expect(svg).toHaveAttribute('fill', 'currentColor');
      expect(svg).toHaveAttribute('data-illustration', name);
      expect(svg).toHaveClass('wds-illustration');
      expect(container.innerHTML).not.toMatch(/fill="(?!currentColor)|stroke="/);
      unmount();
    }
  });

  it('is decorative by default and named when given label, aria-label, or aria-labelledby', () => {
    const { container, unmount } = render(<EmptyBoxIllustration />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    unmount();
    render(<EmptyBoxIllustration label="An empty box" />);
    expect(screen.getByRole('img', { name: 'An empty box' })).not.toHaveAttribute('aria-hidden');
    render(<EmptyBoxIllustration aria-label="Empty state" />);
    expect(screen.getByRole('img', { name: 'Empty state' })).not.toHaveAttribute('aria-hidden');
    render(<><span id="ill-lbl">No items</span><EmptyBoxIllustration aria-labelledby="ill-lbl" /></>);
    expect(screen.getByRole('img', { name: 'No items' })).not.toHaveAttribute('aria-hidden');
  });

  it('WakingCatIllustration supports motion modes, respects data-motion="reduce", and matches rig check', () => {
    expect(() => execFileSync(process.execPath, ['scripts/rig-waking-cat.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
    const { container, unmount } = render(<WakingCatIllustration motion="pause" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('data-slot', 'waking-cat');
    expect(svg).toHaveAttribute('data-illustration', 'cat-waking');
    expect(svg).toHaveAttribute('data-motion', 'pause');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelector('style')?.textContent).toContain('[data-motion="reduce"]');
    unmount();
    render(<WakingCatIllustration aria-label="Cat waking up" />);
    expect(screen.getByRole('img', { name: 'Cat waking up' })).not.toHaveAttribute('aria-hidden');
  });

  it('keeps extra classes and renders on the server', () => {
    const { container } = render(<EmptyBoxIllustration className="max-w-sm" />);
    expect(container.querySelector('svg')).toHaveClass('wds-illustration', 'max-w-sm');
    expect(renderToString(<EmptyBoxIllustration />)).toContain('data-slot="illustration"');
  });
});
