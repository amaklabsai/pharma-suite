import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BlogEditor } from '@/components/admin/BlogEditor';
import { Note } from '@/components/ui';
import { requireAdmin } from '@/lib/admin';
import { getAdminBlogPostBySlug, listAdminBlogPosts } from '@/lib/blog/store';

export const metadata: Metadata = { title: 'Edit blog post' };

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireAdmin(`/admin/blog/${slug}`);
  const [record, { cmsPosts, builtInPosts, tableReady }] = await Promise.all([
    getAdminBlogPostBySlug(slug),
    listAdminBlogPosts(),
  ]);

  if (!record) notFound();

  const seen = new Set<string>();
  const availableSlugs: { slug: string; title: string; lang: 'en' | 'hi' }[] = [];
  for (const post of [...cmsPosts, ...builtInPosts]) {
    if (seen.has(post.slug)) continue;
    seen.add(post.slug);
    availableSlugs.push({ slug: post.slug, title: post.title, lang: post.lang });
  }

  return (
    <div className="max-w-4xl">
      <Link href="/admin/blog" className="link">
        Back to Blog CMS
      </Link>
      <h1 className="title mt-4">Edit blog post</h1>
      <p className="mt-1.5 text-muted [overflow-wrap:anywhere]">/blog/{record.slug}</p>

      {!tableReady && (
        <Note tone="warn" role="alert" className="mt-6">
          The blog database table is not set up yet. Apply Supabase migration{' '}
          <code className="rounded bg-white/70 px-1.5 py-0.5 text-[0.9em] font-medium">
            supabase/migrations/20270102000000_blog_posts.sql
          </code>{' '}
          before saving changes.
        </Note>
      )}

      {record.source === 'builtin' && (
        <Note tone="blue" className="mt-6">
          Saving creates a CMS copy that overrides this built-in guide on <code>/blog</code>.
        </Note>
      )}

      <BlogEditor key={record.slug} mode="edit" initial={record} availableSlugs={availableSlugs} />
    </div>
  );
}
