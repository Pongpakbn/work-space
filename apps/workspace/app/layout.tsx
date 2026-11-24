import type { Metadata } from 'next';
import Link from 'next/link';
import { WdsProvider } from '@pongpakbn/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';
import { THEME_OPTIONS } from '@/lib/theme';
import '@pongpakbn/fonts/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Workspace',
  description: 'Every project built on @pongpakbn/*, with the information needed to start on and maintain it.',
};

// Optional: where the design system Storybook is deployed. Without it the header shows no Storybook link.
const STORYBOOK_URL = process.env.NEXT_PUBLIC_STORYBOOK_URL;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // A static export has no request, so there is no cookie to read: the defaults apply and <ThemeScript>
  // resolves "system" light or dark before first paint.
  const theme = readTheme(() => undefined, THEME_OPTIONS);

  return (
    <html lang="en" data-brand={theme.brand} data-theme={theme.ssrMode} data-density={theme.density} data-contrast={theme.ssrContrast} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode} density={theme.density} contrast={theme.contrast}>
          <WdsProvider lang="en">
            <a href="#content" className="sr-only focus:not-sr-only">Skip to content</a>
            <header className="border-b border-border-subtle bg-surface-card">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-inline-md px-inset-lg py-inset-md">
                <Link href="/" className="text-heading-sm text-text-primary no-underline">Workspace</Link>
                <nav aria-label="Main" className="flex items-center gap-inline-lg text-body-md">
                  <Link href="/" className="text-text-link underline">Projects</Link>
                  {STORYBOOK_URL && <a href={STORYBOOK_URL} className="text-text-link underline" target="_blank" rel="noreferrer">Storybook</a>}
                </nav>
              </div>
            </header>
            <main id="content" className="mx-auto max-w-6xl px-inset-lg py-inset-xl">{children}</main>
          </WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
