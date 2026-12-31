-- Starter is free, so it never runs out. Growth and Pro still need a last paid day.
alter table public.plans alter column paid_until drop not null;
alter table public.plans add constraint paid_plans_have_an_end check (tier = 'starter' or paid_until is not null);
comment on column public.plans.paid_until is 'Last paid day of Growth or Pro. Not used for Starter.';

create or replace function private.paid_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select pharmacy_id from public.plans where tier = 'starter' or paid_until >= private.today() $$;

-- Published, not taken down by an admin, and free or paid within the last 30 days.
create or replace function private.live_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select p.id from public.pharmacies p join public.plans l on l.pharmacy_id = p.id
  where p.published_at is not null and p.suspended_at is null and (l.tier = 'starter' or l.paid_until + 30 >= private.today())
$$;

create or replace function private.log_plan() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.log(new.pharmacy_id, 'PLAN_CHANGED', 'tier', new.tier,
    case when new.tier = 'starter' then 'Plan set to starter, which is free.'
         else 'Plan set to ' || new.tier || ', paid until ' || to_char(new.paid_until, 'DD Mon YYYY') || '.' end);
  return null;
end $$;
