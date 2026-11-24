import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // The Workspace is read-only and has no server: every page is built from the registry data.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // Monorepo: let Turbopack follow the symlinked workspace packages (@pongpakbn/*).
  turbopack: { root: path.join(__dirname, '..', '..') },
};

export default config;
