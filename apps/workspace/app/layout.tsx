import type { Metadata } from 'next';
import { WdsProvider } from '@pongpakbn/ui';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';
import { AppShell } from '@/components/app-shell';
import { projectsData } from '@/lib/projects';
import { buildIndex } from '@/lib/search';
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
  const projects = projectsData.projects.map(({ id, name, icon, accent }) => ({ id, name, icon, accent }));

  return (
    <html lang="en" data-brand={theme.brand} data-theme={theme.ssrMode} data-density={theme.density} data-contrast={theme.ssrContrast} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode} density={theme.density} contrast={theme.contrast}>
          <WdsProvider lang="en">
            <AppShell projects={projects} searchIndex={buildIndex(projectsData)} storybookUrl={STORYBOOK_URL}>{children}</AppShell>
          </WdsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
