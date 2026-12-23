import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    goRoutes: true,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
