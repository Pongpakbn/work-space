import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { WdsProvider } from '@pongpakbn/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';
import { LANG_COOKIE, parseLang, THEME_OPTIONS } from '@/lib/theme';
import '@pongpakbn/fonts/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Workspace — WDS example',
  description: 'Sample Next.js app consuming @pongpakbn/tokens',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const theme = readTheme((name) => jar.get(name)?.value, THEME_OPTIONS);
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);

  return (
    // Server renders the real theme when known; "system" is resolved by <ThemeScript> before paint.
    <html lang={lang} data-brand={theme.brand} data-theme={theme.ssrMode} data-density={theme.density} data-contrast={theme.ssrContrast} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode} density={theme.density} contrast={theme.contrast}>
          <WdsProvider lang={lang}>{children}</WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
