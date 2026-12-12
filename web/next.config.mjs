import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webNodeModules = path.resolve(__dirname, 'node_modules');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['cheerio', 'undici'],
  outputFileTracingRoot: path.resolve(__dirname, '..'),
  experimental: {
    externalDir: true,
  },
  webpack: (config) => {
    const existing = config.resolve.modules || ['node_modules'];
    if (!existing.includes(webNodeModules)) {
      config.resolve.modules = [...existing, webNodeModules];
    }
    return config;
  },
};

export default nextConfig;
