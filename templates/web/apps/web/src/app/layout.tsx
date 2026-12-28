import './globals.css';
import { WdsProvider } from '@app/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@app/ui/themes';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'แอปใหม่' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const theme = readTheme((name) => jar.get(name)?.value, {
    defaultBrand: 'default',
    fixedBrand: true,
  });
  return (
    <html
      lang="th"
      data-brand={theme.brand}
      data-theme={theme.ssrMode}
      data-contrast={theme.ssrContrast}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="bg-background-canvas text-text-primary">
        <ThemeProvider brand={theme.brand} mode={theme.mode} contrast={theme.contrast}>
          <WdsProvider lang="th" currency="THB">
            {children}
          </WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
