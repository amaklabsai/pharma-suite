-- The prices on the home page, set by a platform admin. Each change is a new row, so the older ones are the history.

create table public.price_lists (
  id bigint generated always as identity primary key,
  -- Whole rupees for one licensed store. Starter is free and has no price.
  growth_month integer not null check (growth_month between 1 and 1000000),
  growth_year integer not null check (growth_year between 1 and 10000000),
  pro_month integer not null check (pro_month between 1 and 1000000),
  pro_year integer not null check (pro_year between 1 and 10000000),
  -- Percent off a paid plan for each store after the first.
  extra_store_discount integer not null check (extra_store_discount between 0 and 90),
  -- Paid once. Zero is free.
  setup_fee integer not null check (setup_fee between 0 and 1000000),
  set_by text not null default coalesce(auth.jwt() ->> 'email', ''),
  set_at timestamptz not null default now(),
  constraint a_year_costs_no_more_than_12_months check (growth_year <= growth_month * 12 and pro_year <= pro_month * 12),
  constraint pro_costs_no_less_than_growth check (pro_month >= growth_month and pro_year >= growth_year)
);
alter table public.price_lists enable row level security;
revoke all on table public.price_lists from public, anon, authenticated;

-- What the home page has said until now.
insert into public.price_lists (growth_month, growth_year, pro_month, pro_year, extra_store_discount, setup_fee, set_by)
values (999, 9999, 2499, 24999, 30, 1499, '');

-- Who set a price is for admins only, and nobody rewrites the history.
grant select on public.price_lists to authenticated;
grant insert (growth_month, growth_year, pro_month, pro_year, extra_store_discount, setup_fee) on public.price_lists to authenticated;
create policy "Only an admin sees the price history" on public.price_lists for select to authenticated
  using ((select private.is_admin()));
create policy "Only an admin sets prices" on public.price_lists for insert to authenticated
  with check ((select private.is_admin()));

-- The prices now, for anyone.
create function public.plan_prices()
returns table (growth_month integer, growth_year integer, pro_month integer, pro_year integer, extra_store_discount integer, setup_fee integer)
language sql stable security definer set search_path = ''
as $$
  select l.growth_month, l.growth_year, l.pro_month, l.pro_year, l.extra_store_discount, l.setup_fee
  from public.price_lists l order by l.id desc limit 1
$$;
revoke all on function public.plan_prices from public;
grant execute on function public.plan_prices to anon, authenticated;

-- What one pharmacy was promised. Its owner can't read this, so it isn't in the activity log, which they can.
create table public.agreed_prices (
  pharmacy_id uuid primary key references public.pharmacies (id) on delete cascade,
  amount integer not null check (amount between 0 and 10000000),
  period text not null check (period in ('month', 'year')),
  note varchar(200) not null default '',
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.agreed_prices for each row execute function private.touch();
alter table public.agreed_prices enable row level security;
revoke all on table public.agreed_prices from public, anon, authenticated;
grant select, insert, update, delete on public.agreed_prices to authenticated;
create policy "Only an admin sees and sets agreed prices" on public.agreed_prices for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- /admin/prices is a page now, so no pharmacy may be called that. The same list is in src/lib/slug.ts.
alter table public.pharmacies drop constraint slug_reserved;
alter table public.pharmacies add constraint slug_reserved
  check (slug not in ('www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new', 'dawaready', 'medicine-list', 'prices',
    'dawa-ready', 'account', 'accounts', 'assets', 'autoconfig', 'autodiscover', 'billing', 'blog', 'cdn', 'dashboard', 'demo', 'docs',
    'email', 'ftp', 'help', 'imap', 'login', 'mail', 'official', 'payment', 'payments', 'pop', 'secure', 'security', 'sign-in', 'signin',
    'smtp', 'staging', 'static', 'status', 'support', 'test', 'verify', 'webmail'));
