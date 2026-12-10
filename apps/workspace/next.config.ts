import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // The hub has a server for the auth route group only; catalogue pages remain statically prerendered.
  trailingSlash: true,
  images: { unoptimized: true },
  // Monorepo: let Turbopack follow the symlinked workspace packages (@pongpakbn/*).
  turbopack: { root: path.join(__dirname, '..', '..') },
};

export default config;
