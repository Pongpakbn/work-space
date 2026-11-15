import { useEffect } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import { brands, modes, type Brand, type Mode } from '@wds/tokens';
import { WdsProvider, type WdsLang } from '@wds/ui';
import { ThemeScope } from '@wds/themes';
import './storybook.css';

// Fonts for every brand (production apps self-host; see docs 07 §7.2).
const FONTS = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono&family=Noto+Sans+Thai+Looped:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@500;600;700&display=swap';
if (typeof document !== 'undefined' && !document.getElementById('wds-fonts')) {
  const link = Object.assign(document.createElement('link'), { id: 'wds-fonts', rel: 'stylesheet', href: FONTS });
  document.head.append(link);
}

// Test runs set this per Vitest project (vitest.config.ts) so every story is tested in every theme.
declare const __WDS_TEST_THEME__: string | undefined;
const testTheme = typeof __WDS_TEST_THEME__ !== 'undefined' ? __WDS_TEST_THEME__ : undefined;
const [initialBrand, initialMode, initialLocale = 'th'] = (testTheme ?? 'mono/light/th').split('/') as [Brand, Mode, WdsLang?];

const BRAND_LABEL: Record<string, string> = { mono: 'Mono', default: 'Default', 'brand-a': 'Brand A', 'brand-b': 'Brand B' };

const withTheme: Decorator = (Story, ctx) => {
  const { brand, mode, locale, layout } = ctx.globals as { brand: Brand; mode: Mode; locale: WdsLang; layout: 'single' | 'matrix' };

  // Set on <html> too, so portalled content (Tooltip, later Popover/Modal) gets the theme.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.brand = brand;
    root.dataset.theme = mode;
    root.lang = locale;
  }, [brand, mode, locale]);

  if (layout === 'matrix' && ctx.viewMode !== 'docs') {
    // Visual review: the story in every brand × mode. Only the first panel is interactive and
    // exposed to assistive tech; the copies are inert so queries and play functions stay unambiguous.
    const cells = brands.flatMap((b) => modes.map((m) => [b, m] as const));
    return (
      <WdsProvider lang={locale}>
        <div className="grid gap-stack-md md:grid-cols-2">
          {cells.map(([b, m], i) => (
            <ThemeScope
              key={`${b}/${m}`}
              brand={b}
              mode={m}
              aria-hidden={i > 0 || undefined}
              inert={i > 0 || undefined}
              className="flex flex-col gap-stack-sm rounded-container-md border border-border-subtle bg-background-canvas p-inset-md text-text-primary"
            >
              <p className="font-mono text-caption text-text-muted">{BRAND_LABEL[b]} · {m}</p>
              <Story />
            </ThemeScope>
          ))}
        </div>
      </WdsProvider>
    );
  }

  return (
    <WdsProvider lang={locale}>
      <ThemeScope brand={brand} mode={mode} lang={locale} className="bg-background-canvas p-inset-md text-text-primary">
        <Story />
      </ThemeScope>
    </WdsProvider>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  tags: ['autodocs'],
  globalTypes: {
    brand: {
      description: 'Brand',
      toolbar: { title: 'Brand', icon: 'paintbrush', dynamicTitle: true, items: brands.map((b) => ({ value: b, title: BRAND_LABEL[b] ?? b })) },
    },
    mode: {
      description: 'Color mode',
      toolbar: { title: 'Mode', icon: 'mirror', dynamicTitle: true, items: [{ value: 'light', title: 'Light', icon: 'sun' }, { value: 'dark', title: 'Dark', icon: 'moon' }] },
    },
    locale: {
      description: 'Language',
      toolbar: { title: 'Language', icon: 'globe', dynamicTitle: true, items: [{ value: 'th', title: 'ไทย' }, { value: 'en', title: 'English' }] },
    },
    layout: {
      description: 'Show the story in one theme or all themes',
      toolbar: { title: 'Themes', icon: 'grid', dynamicTitle: true, items: [{ value: 'single', title: 'Current theme' }, { value: 'matrix', title: 'All themes' }] },
    },
  },
  initialGlobals: { brand: initialBrand, mode: initialMode, locale: initialLocale, layout: 'single' },
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, matchers: { color: /(background|color)$/i } },
    // 'error' = axe violations fail the story's test (in Storybook's test panel and in `npm run storybook:test`).
    a11y: { test: 'error' },
    options: {
      storySort: {
        order: ['Introduction', 'Guides', ['Getting started', 'Theming & brands', 'Accessibility'], 'Foundations', ['Colors', 'Typography', 'Spacing, shape & elevation', 'Icons', 'Brands'], 'Patterns', ['App shell', 'Delete with confirm & undo', 'Form with error summary', 'List page states', 'Filters'], 'Components', ['Actions', 'Forms', 'Navigation', ['Navigation', 'Sidebar', 'Tabs'], 'Data display', 'Feedback', ['Alert', 'Toast', 'Progress', 'Skeleton', 'States'], 'Overlays', ['Modal', 'Drawer', 'Popover & Menu', 'Tooltip'], 'Layout']],
      },
    },
  },
};

export default preview;
