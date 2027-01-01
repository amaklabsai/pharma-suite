'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { isMissingBlogTableError } from '@/lib/blog/store';
import type { BlogFaq, BlogSection } from '@/lib/blog/types';
import { supabaseConfig } from '@/lib/supabase/config';
import { serverClient } from '@/lib/supabase/server';

export interface BlogActionResult {
  ok: boolean;
  error?: string;
  slug?: string;
}

export interface SaveBlogInput {
  originalSlug?: string;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  lang: 'en' | 'hi';
  category: string;
  authorName: string;
  authorRole: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  readingMinutes: number;
  tldr: string;
  definitionHeading: string;
  definitionSentence: string;
  sections: BlogSection[];
  faqs: BlogFaq[];
  relatedSlugs: string[];
  ctaHeading: string;
  ctaBody: string;
  status: 'draft' | 'published';
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MISSING_TABLE_MESSAGE =
  'The blog_posts table is not set up yet. Apply Supabase migration 20270102000000_blog_posts.sql and try again.';

function formatDbError(error: { code?: string; message?: string }): string {
  if (isMissingBlogTableError(error)) return MISSING_TABLE_MESSAGE;
  if (error.code === '23505' || /duplicate key|blog_posts_slug_key/i.test(error.message ?? '')) {
    return 'Another blog post already uses this slug.';
  }
  return error.message || 'Could not update the blog post.';
}

function revalidateBlogPaths(slug: string, originalSlug?: string) {
  revalidatePath('/blog');
  revalidatePath(`/blog/${slug}`);
  revalidatePath('/sitemap.xml');
  revalidatePath('/admin/blog');
  revalidatePath(`/admin/blog/${slug}`);
  if (originalSlug && originalSlug !== slug) {
    revalidatePath(`/blog/${originalSlug}`);
    revalidatePath(`/admin/blog/${originalSlug}`);
  }
}

function cleanStringList(items: string[]): string[] {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function cleanSections(sections: BlogSection[]): BlogSection[] {
  return sections
    .map((section) => {
      const cleaned: BlogSection = {
        heading: section.heading.trim(),
        paragraphs: section.paragraphs.map((p) => p.trim()).filter(Boolean),
      };
      const bullets = section.bullets?.map((b) => b.trim()).filter(Boolean);
      if (bullets && bullets.length > 0) cleaned.bullets = bullets;

      const subSections = section.subSections
        ?.map((sub) => {
          const subBullets = sub.bullets?.map((b) => b.trim()).filter(Boolean);
          return {
            heading: sub.heading.trim(),
            paragraphs: sub.paragraphs.map((p) => p.trim()).filter(Boolean),
            ...(subBullets && subBullets.length > 0 ? { bullets: subBullets } : {}),
          };
        })
        .filter((sub) => sub.heading || sub.paragraphs.length > 0 || (sub.bullets && sub.bullets.length > 0));
      if (subSections && subSections.length > 0) cleaned.subSections = subSections;

      if (section.table && section.table.headers.length > 0) {
        const headers = section.table.headers.map((h) => h.trim());
        const rows = section.table.rows
          .map((row) => row.map((cell) => cell.trim()))
          .filter((row) => row.some(Boolean));
        if (headers.some(Boolean) && rows.length > 0) {
          cleaned.table = { headers, rows };
        }
      }

      return cleaned;
    })
    .filter((section) => section.heading || section.paragraphs.length > 0 || section.bullets?.length || section.table);
}

function cleanFaqs(faqs: BlogFaq[]): BlogFaq[] {
  return faqs
    .map((faq) => ({ question: faq.question.trim(), answer: faq.answer.trim() }))
    .filter((faq) => faq.question && faq.answer);
}

export async function saveBlogPostAction(input: SaveBlogInput): Promise<BlogActionResult> {
  await requireAdmin('/admin/blog');

  if (!supabaseConfig) {
    return { ok: false, error: 'Supabase is not configured in this environment.' };
  }

  const slug = input.slug.trim().toLowerCase();
  if (!SLUG_PATTERN.test(slug)) {
    return { ok: false, error: 'Slug must use lowercase letters, numbers, and single hyphens only.' };
  }

  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'Title is required.' };
  }

  const originalSlug = input.originalSlug?.trim().toLowerCase() || undefined;
  const status: 'draft' | 'published' = input.status === 'published' ? 'published' : 'draft';
  const lang: 'en' | 'hi' = input.lang === 'hi' ? 'hi' : 'en';
  const readingMinutes = Math.min(
    60,
    Math.max(1, Math.round(Number.isFinite(input.readingMinutes) ? input.readingMinutes : 5)),
  );

  const db = await serverClient();
  const lookupSlug = originalSlug || slug;

  const { data: existing, error: lookupError } = await db
    .from('blog_posts')
    .select('id, published_at')
    .eq('slug', lookupSlug)
    .maybeSingle();

  if (lookupError) {
    return { ok: false, error: formatDbError(lookupError) };
  }

  const nowIso = new Date().toISOString();
  const publishedAt = status === 'published' ? (existing?.published_at ?? nowIso) : (existing?.published_at ?? null);

  const payload = {
    slug,
    title,
    meta_title: input.metaTitle.trim() || title,
    meta_description: input.metaDescription.trim(),
    lang,
    category: input.category.trim() || 'Guide',
    author_name: input.authorName.trim() || 'DawaReady Editorial Team',
    author_role: input.authorRole.trim() || 'Pharmacy Compliance & Product',
    primary_keyword: input.primaryKeyword.trim(),
    secondary_keywords: cleanStringList(input.secondaryKeywords),
    reading_minutes: readingMinutes,
    tldr: input.tldr.trim(),
    definition_heading: input.definitionHeading.trim(),
    definition_sentence: input.definitionSentence.trim(),
    sections: cleanSections(input.sections),
    faqs: cleanFaqs(input.faqs),
    related_slugs: cleanStringList(input.relatedSlugs).filter((s) => s !== slug),
    cta_heading: input.ctaHeading.trim(),
    cta_body: input.ctaBody.trim(),
    status,
    published_at: publishedAt,
  };

  if (existing) {
    const { error } = await db.from('blog_posts').update(payload).eq('id', existing.id);
    if (error) {
      return { ok: false, error: formatDbError(error) };
    }
  } else {
    const { error } = await db.from('blog_posts').insert(payload);
    if (error) {
      return { ok: false, error: formatDbError(error) };
    }
  }

  revalidateBlogPaths(slug, originalSlug);
  return { ok: true, slug };
}

export async function togglePublishBlogPostAction(
  slug: string,
  nextStatus: 'draft' | 'published',
): Promise<BlogActionResult> {
  await requireAdmin('/admin/blog');

  if (!supabaseConfig) {
    return { ok: false, error: 'Supabase is not configured in this environment.' };
  }

  const cleanSlug = slug.trim().toLowerCase();
  if (!SLUG_PATTERN.test(cleanSlug)) {
    return { ok: false, error: 'Invalid post slug.' };
  }

  const status: 'draft' | 'published' = nextStatus === 'published' ? 'published' : 'draft';
  const db = await serverClient();

  const { data: existing, error: lookupError } = await db
    .from('blog_posts')
    .select('id, published_at')
    .eq('slug', cleanSlug)
    .maybeSingle();

  if (lookupError) {
    return { ok: false, error: formatDbError(lookupError) };
  }
  if (!existing) {
    return { ok: false, error: 'Post not found in CMS.' };
  }

  const updateFields =
    status === 'published'
      ? { status, published_at: existing.published_at ?? new Date().toISOString() }
      : { status };

  const { error } = await db.from('blog_posts').update(updateFields).eq('id', existing.id);
  if (error) {
    return { ok: false, error: formatDbError(error) };
  }

  revalidateBlogPaths(cleanSlug);
  return { ok: true, slug: cleanSlug };
}

export async function deleteBlogPostAction(slug: string): Promise<BlogActionResult> {
  await requireAdmin('/admin/blog');

  if (!supabaseConfig) {
    return { ok: false, error: 'Supabase is not configured in this environment.' };
  }

  const cleanSlug = slug.trim().toLowerCase();
  if (!SLUG_PATTERN.test(cleanSlug)) {
    return { ok: false, error: 'Invalid post slug.' };
  }

  const db = await serverClient();
  const { error } = await db.from('blog_posts').delete().eq('slug', cleanSlug);
  if (error) {
    return { ok: false, error: formatDbError(error) };
  }

  revalidateBlogPaths(cleanSlug);
  return { ok: true, slug: cleanSlug };
}
