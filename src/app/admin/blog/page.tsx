import type { Metadata } from 'next';
import Link from 'next/link';
import { BlogListActions } from '@/components/admin/BlogListActions';
import { Empty, Note, Status } from '@/components/ui';
import { requireAdmin } from '@/lib/admin';
import { listAdminBlogPosts } from '@/lib/blog/store';

export const metadata: Metadata = { title: 'Blog CMS' };

function LangBadge({ lang }: { lang: 'en' | 'hi' }) {
  return (
    <span className="inline-flex items-center rounded-md bg-tint px-2 py-0.5 text-[0.75rem] font-semibold text-muted">
      {lang === 'hi' ? 'हिन्दी' : 'EN'}
    </span>
  );
}

export default async function AdminBlogPage() {
  await requireAdmin('/admin/blog');
  const { cmsPosts, builtInPosts, tableReady } = await listAdminBlogPosts();
  const cmsSlugs = new Set(cmsPosts.map((p) => p.slug));
  const starterGuides = builtInPosts.filter((p) => !cmsSlugs.has(p.slug));

  return (
    <div>
      <Link href="/admin" className="link">
        All pharmacies
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="title">Blog CMS</h1>
          <p className="mt-1.5 text-muted">
            Create, edit, publish, and manage DawaReady pharmacy guides in English and Hindi.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/blog" target="_blank" className="btn btn-soft">
            View blog
          </Link>
          <Link href="/admin/blog/new" className="btn btn-primary">
            New post
          </Link>
        </div>
      </div>

      {!tableReady && (
        <Note tone="warn" role="alert" className="mt-6">
          The blog database table is not set up yet. Apply Supabase migration{' '}
          <code className="rounded bg-white/70 px-1.5 py-0.5 text-[0.9em] font-medium">
            supabase/migrations/20270102000000_blog_posts.sql
          </code>{' '}
          before saving posts. Built-in starter guides remain live on <code>/blog</code>.
        </Note>
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="heading">CMS Posts</h2>
          <span className="text-[0.9375rem] text-muted">{cmsPosts.length} total</span>
        </div>

        {cmsPosts.length === 0 ? (
          <div className="mt-4">
            <Empty
              title="No CMS posts yet"
              action={
                <Link href="/admin/blog/new" className="btn btn-primary">
                  New post
                </Link>
              }
            >
              Create a new guide from scratch or customize one of the built-in starter guides below.
            </Empty>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {cmsPosts.map((post) => (
              <li
                key={post.slug}
                className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/admin/blog/${post.slug}`}
                      className="text-[1.0625rem] font-semibold leading-snug hover:underline [overflow-wrap:anywhere]"
                    >
                      {post.title}
                    </Link>
                    <LangBadge lang={post.lang} />
                    <Status tone={post.status === 'published' ? 'ok' : 'warn'} className="text-[0.875rem]">
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </Status>
                  </div>
                  <p className="mt-1 text-[0.9375rem] text-muted [overflow-wrap:anywhere]">
                    /blog/{post.slug}
                    {post.category ? ` · ${post.category}` : ''}
                    {post.readingMinutes ? ` · ${post.readingMinutes} min read` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-[0.9375rem]">
                    <Link href={`/admin/blog/${post.slug}`} className="link">
                      Edit
                    </Link>
                    {post.status === 'published' && (
                      <Link href={`/blog/${post.slug}`} target="_blank" className="link">
                        View live
                      </Link>
                    )}
                  </div>
                </div>
                <div className="shrink-0">
                  <BlogListActions slug={post.slug} title={post.title} status={post.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="heading">Built-in Starter Guides</h2>
          <span className="text-[0.9375rem] text-muted">
            {starterGuides.length} not yet customized in CMS
          </span>
        </div>
        <p className="mt-1 text-muted">
          These guides ship with the codebase and stay live automatically. Customizing one saves an editable CMS copy that overrides it on <code>/blog</code>.
        </p>

        {starterGuides.length === 0 ? (
          <div className="mt-4">
            <Empty title="All built-in guides are customized">
              Every starter guide now has an editable copy in CMS Posts above.
            </Empty>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {starterGuides.map((post) => (
              <li
                key={post.slug}
                className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[1.0625rem] font-semibold leading-snug [overflow-wrap:anywhere]">
                      {post.title}
                    </span>
                    <LangBadge lang={post.lang} />
                    <Status tone="plain" className="text-[0.875rem] text-muted">
                      Built-in
                    </Status>
                  </div>
                  <p className="mt-1 text-[0.9375rem] text-muted [overflow-wrap:anywhere]">
                    /blog/{post.slug}
                    {post.category ? ` · ${post.category}` : ''}
                    {post.readingMinutes ? ` · ${post.readingMinutes} min read` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-soft btn-sm">
                    View live
                  </Link>
                  <Link href={`/admin/blog/${post.slug}`} className="btn btn-primary btn-sm">
                    Customize in CMS
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
