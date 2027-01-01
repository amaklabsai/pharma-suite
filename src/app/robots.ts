import type { MetadataRoute } from 'next';
import { BUSINESS } from '@/lib/business';

const DISALLOWED_PATHS = ['/admin', '/signin', '/pharmacies'];

const CRAWLERS = [
  'Googlebot',
  'Google-Extended',
  'Bingbot',
  'Applebot-Extended',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'PerplexityBot',
  '*',
];

/**
 * Explicitly welcomes major search and AI search crawlers while keeping
 * authenticated/private app routes out of crawls. /site/ stays crawlable so
 * bots can read its noindex directive directly.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: '/',
      disallow: DISALLOWED_PATHS,
    })),
    sitemap: `${BUSINESS.url}/sitemap.xml`,
  };
}
