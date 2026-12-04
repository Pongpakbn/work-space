import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // The hub has a server for the auth route group only; catalogue pages remain statically prerendered.
  trailingSlash: true,
  images: { unoptimized: true },
  // `workspace:build` builds Storybook into public/storybook/ before `next build`, so a production build links
  // there by default. In dev there is no Storybook in the site, so the link stays hidden unless the variable is set.
  env: {
    NEXT_PUBLIC_STORYBOOK_URL: process.env.NEXT_PUBLIC_STORYBOOK_URL ?? (process.env.NODE_ENV === 'production' ? '/storybook/' : ''),
  },
  // Monorepo: let Turbopack follow the symlinked workspace packages (@pongpakbn/*).
  turbopack: { root: path.join(__dirname, '..', '..') },
};

export default config;
