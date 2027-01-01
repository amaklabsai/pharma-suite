import type { MetadataRoute } from 'next';
import { BUSINESS } from '@/lib/business';

/** Nothing is blocked here: a search engine has to open a page to see that it asks not to be listed. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${BUSINESS.url}/sitemap.xml` };
}
