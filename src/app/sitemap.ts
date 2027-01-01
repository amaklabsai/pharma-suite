import type { MetadataRoute } from 'next';
import { getPublishedPosts } from '@/lib/blog/store';
import { BUSINESS } from '@/lib/business';

const HOME_UPDATED_AT = new Date('2027-01-02');

/** Only indexable, canonical pages. Deprecated priority/changeFrequency tags are omitted. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  const latestPostTime = Math.max(
    HOME_UPDATED_AT.getTime(),
    ...posts.map((post) => new Date(post.updatedAt).getTime()).filter((t) => !Number.isNaN(t)),
  );

  return [
    { url: BUSINESS.url, lastModified: HOME_UPDATED_AT },
    { url: `${BUSINESS.url}/free-fsda-website`, lastModified: HOME_UPDATED_AT },
    { url: `${BUSINESS.url}/pricing`, lastModified: HOME_UPDATED_AT },
    { url: `${BUSINESS.url}/blog`, lastModified: new Date(latestPostTime) },
    ...posts.map((post) => ({
      url: `${BUSINESS.url}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
    })),
  ];
}
