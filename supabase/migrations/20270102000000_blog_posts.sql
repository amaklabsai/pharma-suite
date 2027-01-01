-- Blog CMS posts managed by platform admins. Public visitors read only published posts.

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  meta_title text not null default '',
  meta_description text not null default '',
  lang text not null default 'en' check (lang in ('en', 'hi')),
  category text not null default 'Guide',
  author_name text not null default 'DawaReady Editorial Team',
  author_role text not null default 'Pharmacy Compliance & Product',
  primary_keyword text not null default '',
  secondary_keywords text[] not null default '{}',
  reading_minutes integer not null default 5 check (reading_minutes between 1 and 60),
  tldr text not null default '',
  definition_heading text not null default '',
  definition_sentence text not null default '',
  sections jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  related_slugs text[] not null default '{}',
  cta_heading text not null default '',
  cta_body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index blog_posts_status_updated_idx on public.blog_posts (status, updated_at desc);

create trigger touch before update on public.blog_posts for each row execute function private.touch();

alter table public.blog_posts enable row level security;
revoke all on table public.blog_posts from public, anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

create policy "Anyone reads published blog posts" on public.blog_posts for select to anon, authenticated
  using (status = 'published');

create policy "Only an admin reads and edits all blog posts" on public.blog_posts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
