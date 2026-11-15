import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { WdsProvider } from '@wds/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@wds/themes';
import { LANG_COOKIE, parseLang, THEME_OPTIONS } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
  title: 'Workspace — WDS example',
  description: 'Sample Next.js app consuming @wds/tokens',
};

const FONTS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono&family=Noto+Sans+Thai+Looped:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@500;600;700&display=swap';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const theme = readTheme((name) => jar.get(name)?.value, THEME_OPTIONS);
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);

  return (
    // Server renders the real theme when known; "system" is resolved by <ThemeScript> before paint.
    <html lang={lang} data-brand={theme.brand} data-theme={theme.ssrMode} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode}>
          <WdsProvider lang={lang}>{children}</WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
