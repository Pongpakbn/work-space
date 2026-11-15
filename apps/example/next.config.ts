import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // Monorepo: let Turbopack follow the symlinked workspace packages (@wds/tokens).
  turbopack: { root: path.join(__dirname, '..', '..') },
};

export default config;
