import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The icon package has thousands of files; load only the ones used.
  experimental: { optimizePackageImports: ['@phosphor-icons/react'] },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
