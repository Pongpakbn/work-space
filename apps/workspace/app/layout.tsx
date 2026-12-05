import type { Metadata } from 'next';
import { WdsProvider } from '@pongpakbn/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';
import { THEME_OPTIONS } from '@/lib/theme';
import '@pongpakbn/fonts/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Workspace',
  description: 'Every registered project, with its design-system versions and the information needed to start on and maintain it.',
};

// The root layout must not read cookies: the catalogue pages stay statically prerendered and only the
// auth route group is dynamic. <ThemeScript> resolves the stored theme before first paint.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = readTheme(() => undefined, THEME_OPTIONS);

  return (
    <html lang="en" data-brand={theme.brand} data-theme={theme.ssrMode} data-density={theme.density} data-contrast={theme.ssrContrast} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode} density={theme.density} contrast={theme.contrast}>
          <WdsProvider lang="en">{children}</WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
