import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { cookieGetter, readTheme, themeScript } from './config.js';
import { ThemeProvider, ThemeScope, useTheme } from './provider.js';

// Controllable prefers-color-scheme.
let dark = false;
let moreContrast = false;
const listeners = new Set<() => void>();
beforeEach(() => {
  dark = false;
  moreContrast = false;
  listeners.clear();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() { return query.includes('dark') ? dark : query.includes('contrast') ? moreContrast : false; },
    media: query,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  })) as unknown as typeof window.matchMedia;
  document.cookie.split(';').forEach((c) => (document.cookie = `${c.split('=')[0].trim()}=; max-age=0; path=/`));
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.brand;
});
afterEach(() => listeners.clear());
const setSystemDark = (v: boolean) => { dark = v; listeners.forEach((cb) => cb()); };

describe('readTheme (server)', () => {
  const get = (jar: Record<string, string>) => (n: string) => jar[n];

  it('reads brand + mode, renders "system" as light for SSR', () => {
    expect(readTheme(get({ 'wds-brand': 'brand-a', 'wds-theme': 'dark' }), { defaultBrand: 'mono', brands: ['mono', 'brand-a'] }))
      .toMatchObject({ brand: 'brand-a', mode: 'dark', ssrMode: 'dark' });
    expect(readTheme(get({}), { defaultBrand: 'mono' })).toMatchObject({ brand: 'mono', mode: 'system', ssrMode: 'light' });
  });

  it('rejects unknown brands and garbage modes; fixedBrand ignores the cookie', () => {
    expect(readTheme(get({ 'wds-brand': 'evil', 'wds-theme': 'neon' }), { defaultBrand: 'mono', brands: ['mono'] }))
      .toMatchObject({ brand: 'mono', mode: 'system', ssrMode: 'light' });
    expect(readTheme(get({ 'wds-brand': 'brand-a' }), { defaultBrand: 'mono', fixedBrand: true }).brand).toBe('mono');
  });

  it('parses a raw Cookie header', () => {
    expect(cookieGetter('a=1; wds-theme=dark')('wds-theme')).toBe('dark');
  });
});

describe('themeScript (no flash)', () => {
  const run = () => new Function(themeScript())();

  it('applies an explicit cookie', () => {
    document.cookie = 'wds-theme=dark; path=/';
    run();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('resolves "system" from prefers-color-scheme', () => {
    document.cookie = 'wds-theme=system; path=/';
    dark = true;
    run();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('never throws when matchMedia is unavailable', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    expect(run).not.toThrow();
  });
});

function Controls() {
  const { mode, resolvedMode, setMode, setBrand, brand } = useTheme();
  return (
    <div>
      <p>{`${brand}:${mode}:${resolvedMode}`}</p>
      <button onClick={() => setMode('dark')}>dark</button>
      <button onClick={() => setMode('system')}>system</button>
      <button onClick={() => setBrand('brand-b')}>brand-b</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  it('writes <html data-*> and cookies, follows the system while in "system"', () => {
    render(<ThemeProvider brand="mono" mode="light"><Controls /></ThemeProvider>);
    const html = document.documentElement;
    expect(html.dataset.brand).toBe('mono');
    expect(html.dataset.theme).toBe('light');

    act(() => screen.getByText('dark').click());
    expect(html.dataset.theme).toBe('dark');
    expect(document.cookie).toContain('wds-theme=dark');

    act(() => screen.getByText('system').click());
    expect(html.dataset.theme).toBe('light');
    act(() => setSystemDark(true));
    expect(html.dataset.theme).toBe('dark');
    expect(screen.getByText('mono:system:dark')).toBeInTheDocument();

    act(() => screen.getByText('brand-b').click());
    expect(html.dataset.brand).toBe('brand-b');
    expect(document.cookie).toContain('wds-brand=brand-b');
  });

  it('useTheme outside a provider fails loudly', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Controls />)).toThrow(/inside <ThemeProvider>/);
  });
});

describe('density and contrast', () => {
  const get = (jar: Record<string, string>) => (n: string) => jar[n];

  it('readTheme reads them, ignores garbage, and renders "system" contrast as standard for SSR', () => {
    expect(readTheme(get({ 'wds-density': 'compact', 'wds-contrast': 'more' }), { defaultBrand: 'mono' }))
      .toMatchObject({ density: 'compact', contrast: 'more', ssrContrast: 'more' });
    expect(readTheme(get({ 'wds-density': 'tiny', 'wds-contrast': 'loud' }), { defaultBrand: 'mono' }))
      .toMatchObject({ density: 'comfortable', contrast: 'system', ssrContrast: 'standard' });
  });

  it('themeScript resolves contrast: cookie wins, "system" follows prefers-contrast', () => {
    const run = () => new Function(themeScript())();
    document.cookie = 'wds-contrast=more; path=/';
    run();
    expect(document.documentElement.dataset.contrast).toBe('more');
    document.cookie = 'wds-contrast=system; path=/';
    moreContrast = false;
    run();
    expect(document.documentElement.dataset.contrast).toBe('standard');
    moreContrast = true;
    run();
    expect(document.documentElement.dataset.contrast).toBe('more');
  });

  function Controls2() {
    const { density, setDensity, contrast, setContrast, resolvedContrast } = useTheme();
    return (
      <div>
        <p>{`${density}:${contrast}:${resolvedContrast}`}</p>
        <button onClick={() => setDensity('compact')}>compact</button>
        <button onClick={() => setContrast('more')}>more</button>
        <button onClick={() => setContrast('system')}>system</button>
      </div>
    );
  }

  it('ThemeProvider sets data-density / data-contrast, persists cookies, and follows prefers-contrast', () => {
    render(<ThemeProvider brand="mono" mode="light"><Controls2 /></ThemeProvider>);
    const html = document.documentElement;
    expect(html.dataset.density).toBe('comfortable');
    expect(html.dataset.contrast).toBe('standard');

    act(() => screen.getByText('compact').click());
    expect(html.dataset.density).toBe('compact');
    expect(document.cookie).toContain('wds-density=compact');

    act(() => screen.getByText('more').click());
    expect(html.dataset.contrast).toBe('more');
    expect(document.cookie).toContain('wds-contrast=more');

    act(() => screen.getByText('system').click());
    expect(html.dataset.contrast).toBe('standard');
    expect(screen.getByText('compact:system:standard')).toBeInTheDocument();
  });

  it('ThemeScope can set a local density and contrast', () => {
    render(<ThemeScope brand="mono" mode="light" density="compact" contrast="more" data-testid="s" />);
    expect(screen.getByTestId('s')).toHaveAttribute('data-density', 'compact');
    expect(screen.getByTestId('s')).toHaveAttribute('data-contrast', 'more');
  });
});

describe('ThemeScope', () => {
  it('always sets both attributes, inheriting brand from the provider', () => {
    render(
      <ThemeProvider brand="brand-a" mode="light">
        <ThemeScope mode="dark" data-testid="outer">
          <ThemeScope brand="mono" data-testid="inner" />
        </ThemeScope>
      </ThemeProvider>,
    );
    const outer = screen.getByTestId('outer');
    expect(outer).toHaveAttribute('data-brand', 'brand-a');
    expect(outer).toHaveAttribute('data-theme', 'dark');
    const inner = screen.getByTestId('inner');
    expect(inner).toHaveAttribute('data-brand', 'mono');
    expect(inner).toHaveAttribute('data-theme', 'dark'); // inherited from the nearest scope, not the root
  });

  it('works standalone with both props, and refuses to guess without them', () => {
    render(<ThemeScope brand="mono" mode="dark" data-testid="s" />);
    expect(screen.getByTestId('s')).toHaveAttribute('data-theme', 'dark');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ThemeScope mode="dark" />)).toThrow(/needs brand and mode/);
  });
});
