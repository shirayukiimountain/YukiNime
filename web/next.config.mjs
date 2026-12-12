import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['cheerio'],
  outputFileTracingRoot: path.resolve(__dirname, '..'),
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
