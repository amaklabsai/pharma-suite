import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { ALL_POSTS, getPostBySlug } from './posts';
import type { BlogFaq, BlogPost, BlogSection } from './types';
import { supabaseConfig } from '@/lib/supabase/config';
import { serverClient } from '@/lib/supabase/server';

export interface CmsBlogRecord extends BlogPost {
  id?: string;
  status: 'draft' | 'published';
  source: 'cms' | 'builtin';
}

interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  meta_title: string;
  meta_description: string;
  lang: 'en' | 'hi';
  category: string;
  author_name: string;
  author_role: string;
  primary_keyword: string;
  secondary_keywords: string[] | null;
  reading_minutes: number;
  tldr: string;
  definition_heading: string;
  definition_sentence: string;
  sections: BlogSection[] | null;
  faqs: BlogFaq[] | null;
  related_slugs: string[] | null;
  cta_heading: string;
  cta_body: string;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

const BLOG_COLUMNS =
  'id, slug, title, meta_title, meta_description, lang, category, author_name, author_role, primary_keyword, secondary_keywords, reading_minutes, tldr, definition_heading, definition_sentence, sections, faqs, related_slugs, cta_heading, cta_body, status, published_at, created_at, updated_at';

export function isMissingBlogTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = error.message ?? '';
  return /schema cache|does not exist|could not find the table.*blog_posts/i.test(msg);
}

function mapRowToCmsRecord(row: BlogPostRow): CmsBlogRecord {
  const publishedAt = row.published_at ?? row.created_at;
  const updatedAt = row.updated_at ?? publishedAt;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: row.meta_title || row.title,
    metaDescription: row.meta_description || '',
    lang: row.lang === 'hi' ? 'hi' : 'en',
    publishedAt,
    updatedAt,
    author: {
      name: row.author_name || 'DawaReady Editorial Team',
      role: row.author_role || 'Pharmacy Compliance & Product',
    },
    category: row.category || 'Guide',
    primaryKeyword: row.primary_keyword || '',
    secondaryKeywords: Array.isArray(row.secondary_keywords) ? row.secondary_keywords : [],
    readingMinutes: Number.isFinite(row.reading_minutes) ? row.reading_minutes : 5,
    tldr: row.tldr || '',
    definitionHeading: row.definition_heading || '',
    definitionSentence: row.definition_sentence || '',
    sections: Array.isArray(row.sections) ? row.sections : [],
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    relatedSlugs: Array.isArray(row.related_slugs) ? row.related_slugs : [],
    ctaHeading: row.cta_heading || '',
    ctaBody: row.cta_body || '',
    status: row.status === 'published' ? 'published' : 'draft',
    source: 'cms',
  };
}

function toBlogPost(record: CmsBlogRecord): BlogPost {
  const { id: _id, status: _status, source: _source, ...post } = record;
  return post;
}

function toBuiltInRecord(post: BlogPost): CmsBlogRecord {
  return {
    ...post,
    status: 'published',
    source: 'builtin',
  };
}

function sortNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const timeA = Date.parse(a.updatedAt || a.publishedAt) || 0;
    const timeB = Date.parse(b.updatedAt || b.publishedAt) || 0;
    return timeB - timeA;
  });
}

function publicClient() {
  if (!supabaseConfig) return null;
  // Unauthenticated client keeps public blog routes compatible with ISR (no cookie reads).
  return createClient(supabaseConfig.url, supabaseConfig.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public list of published posts. CMS rows override built-in starter posts with the same slug. */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const db = publicClient();
  if (!db) return sortNewestFirst(ALL_POSTS);

  const { data, error } = await db
    .from('blog_posts')
    .select(BLOG_COLUMNS)
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
    .overrideTypes<BlogPostRow[], { merge: false }>();

  if (error) {
    if (isMissingBlogTableError(error)) return sortNewestFirst(ALL_POSTS);
    throw new Error(`Could not read published blog posts: ${error.message}`);
  }

  const bySlug = new Map<string, BlogPost>();
  for (const post of ALL_POSTS) {
    bySlug.set(post.slug, post);
  }
  for (const row of data ?? []) {
    const cmsPost = toBlogPost(mapRowToCmsRecord(row));
    bySlug.set(cmsPost.slug, cmsPost);
  }

  return sortNewestFirst(Array.from(bySlug.values()));
}

/** Public single-post lookup. Published CMS row overrides built-in post with the same slug. */
export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | undefined> {
  const db = publicClient();
  if (!db) return getPostBySlug(slug);

  const { data, error } = await db
    .from('blog_posts')
    .select(BLOG_COLUMNS)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()
    .overrideTypes<BlogPostRow, { merge: false }>();

  if (error) {
    if (isMissingBlogTableError(error)) return getPostBySlug(slug);
    throw new Error(`Could not read blog post: ${error.message}`);
  }

  if (data) return toBlogPost(mapRowToCmsRecord(data));
  return getPostBySlug(slug);
}

/** Admin view of all CMS rows plus built-in starter guides not yet overridden in CMS. */
export async function listAdminBlogPosts(): Promise<{
  cmsPosts: CmsBlogRecord[];
  builtInPosts: CmsBlogRecord[];
  tableReady: boolean;
}> {
  const allBuiltIn = ALL_POSTS.map(toBuiltInRecord);
  if (!supabaseConfig) {
    return { cmsPosts: [], builtInPosts: allBuiltIn, tableReady: false };
  }

  const db = await serverClient();
  const { data, error } = await db
    .from('blog_posts')
    .select(BLOG_COLUMNS)
    .order('updated_at', { ascending: false })
    .overrideTypes<BlogPostRow[], { merge: false }>();

  if (error) {
    if (isMissingBlogTableError(error)) {
      return { cmsPosts: [], builtInPosts: allBuiltIn, tableReady: false };
    }
    throw new Error(`Could not read admin blog posts: ${error.message}`);
  }

  const cmsPosts = (data ?? []).map(mapRowToCmsRecord);
  const overriddenSlugs = new Set(cmsPosts.map((p) => p.slug));
  const builtInPosts = allBuiltIn.filter((p) => !overriddenSlugs.has(p.slug));

  return { cmsPosts, builtInPosts, tableReady: true };
}

/** Admin lookup by slug: checks CMS table first, then falls back to built-in starter guide. */
export async function getAdminBlogPostBySlug(slug: string): Promise<CmsBlogRecord | null> {
  if (supabaseConfig) {
    const db = await serverClient();
    const { data, error } = await db
      .from('blog_posts')
      .select(BLOG_COLUMNS)
      .eq('slug', slug)
      .maybeSingle()
      .overrideTypes<BlogPostRow, { merge: false }>();

    if (error && !isMissingBlogTableError(error)) {
      throw new Error(`Could not read blog post for editing: ${error.message}`);
    }
    if (!error && data) {
      return mapRowToCmsRecord(data);
    }
  }

  const builtIn = getPostBySlug(slug);
  return builtIn ? toBuiltInRecord(builtIn) : null;
}
