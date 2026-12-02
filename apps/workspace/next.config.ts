import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // The Workspace is read-only and has no server: every page is built from the registry data.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // `workspace:build` builds Storybook into out/storybook/ after the export, so a production build links there by
  // default. In dev there is no Storybook in the site, so the link stays hidden unless the variable is set.
  env: {
    NEXT_PUBLIC_STORYBOOK_URL: process.env.NEXT_PUBLIC_STORYBOOK_URL ?? (process.env.NODE_ENV === 'production' ? '/storybook/' : ''),
  },
  // Monorepo: let Turbopack follow the symlinked workspace packages (@pongpakbn/*).
  turbopack: { root: path.join(__dirname, '..', '..') },
};

export default config;
