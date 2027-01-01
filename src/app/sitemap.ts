import type { MetadataRoute } from 'next';
import { BUSINESS } from '@/lib/business';

/** Only pages that search engines may list. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: BUSINESS.url }];
}
