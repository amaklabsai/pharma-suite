-- Anyone with an emailed code can start a pharmacy on Starter. A platform admin checks its licence
-- before its page first goes live, and again whenever what was checked changes.
--
--   checked_at null, sent_at null   not sent yet, or sent back (check_note says why)
--   checked_at null, sent_at set    waiting for the first check
--   checked_at set,  sent_at null   checked; the owner publishes and takes down freely
--   checked_at set,  sent_at set    checked before, but the licence or address has changed since

alter table public.pharmacies
  -- Who started it. Null when an admin created it.
  add column created_by uuid references auth.users (id) on delete set null,
  add column checked_at timestamptz,
  add column sent_at timestamptz,
  add column check_note varchar(300) not null default '';
create index pharmacies_created_by on public.pharmacies (created_by);
create index pharmacies_to_check on public.pharmacies (sent_at) where sent_at is not null;

-- A page that is already live was put there before this rule.
update public.pharmacies set checked_at = published_at where published_at is not null;
alter table public.pharmacies add constraint live_pages_are_checked check (published_at is null or checked_at is not null);

alter table public.pharmacies drop constraint slug_reserved;
alter table public.pharmacies add constraint slug_reserved
  check (slug not in ('www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new', 'dawaready'));

-- Who invited the signed-in person, so that they join instead of starting a second pharmacy.
create function public.my_invitations() returns table (store_name text)
language sql stable security definer set search_path = ''
as $$
  select distinct s.store_name::text
  from auth.users u
  join public.invitations i on i.email = lower(u.email) and i.accepted_at is null and i.expires_at > now()
  join public.store_profiles s on s.pharmacy_id = i.pharmacy_id
  where u.id = auth.uid() and u.email_confirmed_at is not null
  order by 1
$$;

create function public.start_pharmacy(p_slug text, p_store_name text, p_display_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  -- The same proof as accept_invitations: this person reads that inbox.
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null)
     or not coalesce(auth.jwt() -> 'amr' @> '[{"method": "otp"}]', false) then
    raise exception 'Sign in with the code we email you first.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_display_name, ''))) < 2 then
    raise exception 'Enter your name.' using errcode = 'check_violation';
  end if;
  -- One at a time for each person, so that two quick presses can't pass the limit.
  perform pg_advisory_xact_lock(hashtextextended('start_pharmacy ' || auth.uid(), 0));
  if (select count(*) from public.pharmacies where created_by = auth.uid()) >= 3 then
    raise exception 'You have already started 3 pharmacies. Contact us to add more.' using errcode = 'check_violation';
  end if;

  insert into public.pharmacies (slug, created_by) values (lower(btrim(p_slug)), auth.uid()) returning id into v_id;
  insert into public.store_profiles (pharmacy_id, store_name) values (v_id, btrim(p_store_name));
  insert into public.pharmacists (pharmacy_id) values (v_id);
  insert into public.members (pharmacy_id, user_id, role, display_name) values (v_id, auth.uid(), 'owner', btrim(p_display_name));
  insert into public.plans (pharmacy_id, tier) values (v_id, 'starter');
  return v_id;
end $$;

create function public.send_for_check(p_pharmacy uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_missing text[];
begin
  perform private.require(p_pharmacy, true, true);
  v_missing := private.missing_details(p_pharmacy, true);
  if cardinality(v_missing) > 0 then
    raise exception 'Still missing: %.', array_to_string(v_missing, ', ') using errcode = 'check_violation';
  end if;
  update public.pharmacies set sent_at = now(), check_note = '' where id = p_pharmacy and checked_at is null and sent_at is null;
  if found then perform private.log(p_pharmacy, 'SENT_FOR_CHECK', 'store', '', 'Sent the pharmacy to be checked.'); end if;
end $$;

-- p_sent_at is the time shown to the admin. It moves when the owner changes what is being checked,
-- so nobody approves a licence number they have not seen.
create function public.admin_check(p_pharmacy uuid, p_sent_at timestamptz, p_approved boolean, p_reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_first boolean;
  v_missing text[];
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  if not p_approved and length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Say what to fix. The owner sees this.' using errcode = 'check_violation';
  end if;
  select checked_at is null into v_first from public.pharmacies where id = p_pharmacy and sent_at = p_sent_at for update;
  if not found then
    raise exception 'This has changed since you opened it. Reload the page and look again.' using errcode = 'check_violation';
  end if;

  if p_approved then
    v_missing := private.missing_details(p_pharmacy, true);
    if cardinality(v_missing) > 0 then
      raise exception 'The owner has since removed: %. Send it back.', array_to_string(v_missing, ', ') using errcode = 'check_violation';
    end if;
    -- The first approval publishes. Later ones leave the page as the owner has it.
    update public.pharmacies
    set checked_at = now(), sent_at = null, check_note = '', published_at = case when v_first then now() else published_at end
    where id = p_pharmacy;
    perform private.log(p_pharmacy, 'CHECKED', 'store', '', case when v_first then 'Checked the pharmacy and put the page live.' else 'Checked the changed details.' end);
  else
    update public.pharmacies set checked_at = null, sent_at = null, published_at = null, check_note = btrim(p_reason) where id = p_pharmacy;
    perform private.log(p_pharmacy, 'SENT_BACK', 'store', '', 'Sent the pharmacy back to the owner: ' || btrim(p_reason));
  end if;
end $$;

create or replace function public.publish_pharmacy(p_pharmacy uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_missing text[];
begin
  perform private.require(p_pharmacy, true, true);
  v_missing := private.missing_details(p_pharmacy, true);
  if cardinality(v_missing) > 0 then
    raise exception 'Still missing: %.', array_to_string(v_missing, ', ') using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.pharmacies where id = p_pharmacy and checked_at is null) then
    raise exception 'The pharmacy has to be checked before its page first goes live.' using errcode = 'check_violation';
  end if;
  update public.pharmacies set published_at = now() where id = p_pharmacy and published_at is null;
  if found then perform private.log(p_pharmacy, 'PUBLISHED', 'store', '', 'Put the page live.'); end if;
end $$;

-- Whatever says which shop this is. A live page stays up while the change is looked at.
create function private.check_again() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.pharmacies set sent_at = now() where id = new.pharmacy_id and (checked_at is not null or sent_at is not null);
  return null;
end $$;
create trigger check_again after update on public.store_profiles for each row
  when ((old.store_name, old.licence_title, old.form_20_number, old.form_21_number, old.licence_holder_name, old.premises_address, old.revenue_district)
        is distinct from
        (new.store_name, new.licence_title, new.form_20_number, new.form_21_number, new.licence_holder_name, new.premises_address, new.revenue_district))
  execute function private.check_again();

revoke all on function private.check_again() from public, anon, authenticated;
revoke all on function public.my_invitations, public.start_pharmacy, public.send_for_check, public.admin_check from public, anon;
grant execute on function public.my_invitations, public.start_pharmacy, public.send_for_check, public.admin_check to authenticated;
