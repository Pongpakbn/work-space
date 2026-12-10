import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = (name: string) => path.resolve(dirname, `../../../packages/${name}/src/index.ts`);

const config: StorybookConfig = {
  // Component stories live next to the components (packages/ui/src/components/*.stories.tsx);
  // foundations and guides live in this app.
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)', '../../../packages/ui/src/**/*.stories.@(ts|tsx)'],
  addons: [
    // GitHub-flavoured Markdown, so tables in the guides render as tables (MDX alone shows them as raw pipes).
    { name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } } },
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  framework: { name: '@storybook/react-vite', options: {} },
  // The Workspace logo for the sidebar brand (manager.ts), served from the Workspace site's public folder.
  staticDirs: [
    { from: '../../workspace/public/logos', to: '/logos' },
    { from: '../../../packages/cat-avatars/assets', to: '/cat-avatars' },
  ],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // Hide Storybook's own onboarding checklist in the sidebar; our Introduction page replaces it.
  features: { sidebarOnboardingChecklist: false },
  async viteFinal(config) {
    const { mergeConfig } = await import('vite');
    return mergeConfig(config, {
      plugins: [tailwindcss()],
      // Use @pongpakbn/* SOURCE (HMR, no build step). Stories import components relatively, so the
      // preview's WdsProvider and the components share one module instance.
      resolve: { alias: { '@pongpakbn/ui': pkg('ui'), '@pongpakbn/auth': pkg('auth'), '@pongpakbn/icons': pkg('icons'), '@pongpakbn/themes': pkg('themes'), '@pongpakbn/cat-avatars': pkg('cat-avatars'), '@pongpakbn/illustrations': pkg('illustrations') } },
    });
  },
};

export default config;
