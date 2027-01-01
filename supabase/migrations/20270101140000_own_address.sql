-- A short web address for one pharmacy, such as sharma-medical.dawaready.com. A platform admin switches it on.
-- Its usual address, /site/<slug>, always works too: that is the one printed on counter signs.

alter table public.pharmacies add column own_address boolean not null default false;
comment on column public.pharmacies.own_address is 'Switched on by an admin. Works only while a Growth or Pro plan is paid.';

-- Every address can now become the first part of a web address, so none may look like the product's own.
-- The same list is in src/lib/slug.ts.
alter table public.pharmacies drop constraint slug_reserved;
alter table public.pharmacies add constraint slug_reserved
  check (slug not in ('www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new', 'dawaready', 'medicine-list',
    'dawa-ready', 'account', 'accounts', 'assets', 'autoconfig', 'autodiscover', 'billing', 'blog', 'cdn', 'dashboard', 'demo', 'docs',
    'email', 'ftp', 'help', 'imap', 'login', 'mail', 'official', 'payment', 'payments', 'pop', 'secure', 'security', 'sign-in', 'signin',
    'smtp', 'staging', 'static', 'status', 'support', 'test', 'verify', 'webmail'));

create function public.admin_set_own_address(p_pharmacy uuid, p_on boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  if p_on and not exists (select 1 from public.plans where pharmacy_id = p_pharmacy and tier in ('growth', 'pro') and paid_until >= private.today()) then
    raise exception 'This comes with Growth and Pro. Change the plan first.' using errcode = 'check_violation';
  end if;
  update public.pharmacies set own_address = p_on where id = p_pharmacy and own_address <> p_on;
  if found then
    perform private.log(p_pharmacy, 'OWN_ADDRESS', 'store', '', 'Own web address switched ' || case when p_on then 'on' else 'off' end || ' by the platform.');
  end if;
end $$;
revoke all on function public.admin_set_own_address from public, anon;
grant execute on function public.admin_set_own_address to authenticated;

-- As before, and now also whether the page may open at its own address. Visitors can't see when a plan ends, so the page asks.
create or replace function public.open_forms(p_slug text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'questions', private.open_pharmacy(p_slug, false) is not null,
    'delivery', private.open_pharmacy(p_slug, true) is not null,
    'own_address', exists (
      select 1 from public.pharmacies p join public.plans l on l.pharmacy_id = p.id
      where p.slug = lower(btrim(p_slug)) and p.own_address and l.tier in ('growth', 'pro') and l.paid_until >= private.today()
        and p.id in (select private.live_pharmacies())))
$$;
