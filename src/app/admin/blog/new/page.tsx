import type { Metadata } from 'next';
import Link from 'next/link';
import { BlogEditor } from '@/components/admin/BlogEditor';
import { Note } from '@/components/ui';
import { requireAdmin } from '@/lib/admin';
import { listAdminBlogPosts } from '@/lib/blog/store';

export const metadata: Metadata = { title: 'New blog post' };

export default async function NewBlogPostPage() {
  await requireAdmin('/admin/blog/new');
  const { cmsPosts, builtInPosts, tableReady } = await listAdminBlogPosts();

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
      <h1 className="title mt-4">New blog post</h1>
      <p className="mt-1.5 text-muted">
        Draft an SEO/AEO-ready guide with structured sections, FAQs, and related links.
      </p>

      {!tableReady && (
        <Note tone="warn" role="alert" className="mt-6">
          The blog database table is not set up yet. Apply Supabase migration{' '}
          <code className="rounded bg-white/70 px-1.5 py-0.5 text-[0.9em] font-medium">
            supabase/migrations/20270102000000_blog_posts.sql
          </code>{' '}
          before saving posts.
        </Note>
      )}

      <BlogEditor mode="new" availableSlugs={availableSlugs} />
    </div>
  );
}
