import type { NextConfig } from 'next';
import { APP_URL } from './src/lib/business';

/** A pharmacy's own address, such as sharma-medical.dawaready.com. */
const has = [{ type: 'host' as const, value: `(?<store>(?!www\\.)[a-z0-9-]+)\\.${new URL(APP_URL).hostname.replaceAll('.', '\\.')}` }];

const nextConfig: NextConfig = {
  // The icon package has thousands of files; load only the ones used.
  experimental: { optimizePackageImports: ['@phosphor-icons/react'] },
  images: {
    unoptimized: true,
  },
  // Only the public page opens at a pharmacy's own address. The layout of /site/<slug> checks that it is switched on.
  rewrites: async () => ({
    beforeFiles: [
      { source: '/', has, destination: '/site/:store' },
      { source: '/:page(medicines|policies|inquiry|order)', has, destination: '/site/:store/:page' },
    ],
    afterFiles: [],
    fallback: [],
  }),
  // Everything else, signing in above all, stays on the main address.
  redirects: async () => [
    { source: '/dashboard', has, destination: `${APP_URL}/site/:store/dashboard`, permanent: false },
    { source: '/:page((?!(?:medicines|policies|inquiry|order|dashboard)$).+)', has, destination: `${APP_URL}/:page`, permanent: false },
  ],
};

export default nextConfig;
