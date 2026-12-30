-- Who can see and do what.
--
--   Visitor (anon)        reads live pharmacies only; writes only through submit_* and withdraw_*
--   Staff                 their own pharmacy: stock, questions, orders
--   Owner                 also the licence, pharmacist, publishing and staff
--   Pharmacist (a mark)   the only one who can approve a delivery order
--   Platform admin        creates pharmacies, sets plans, takes pages down; can't read customers' questions or orders
--
-- A signed-in person sees only their own pharmacies, even live ones of others. Public pages must
-- therefore be loaded without a session.

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------

-- The day in India. The server's own date is five and a half hours behind.
create function private.today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.platform_admins where user_id = (select auth.uid())) $$;

create function private.my_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select pharmacy_id from public.members where user_id = (select auth.uid()) $$;

create function private.owned_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select pharmacy_id from public.members where user_id = (select auth.uid()) and role = 'owner' $$;

create function private.paid_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$ select pharmacy_id from public.plans where paid_until >= private.today() $$;

-- Published, not taken down by an admin, and paid within the last 30 days.
create function private.live_pharmacies() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select p.id from public.pharmacies p join public.plans l on l.pharmacy_id = p.id
  where p.published_at is not null and p.suspended_at is null and l.paid_until + 30 >= private.today()
$$;

create function private.log(p_pharmacy uuid, p_action text, p_entity text, p_entity_id text, p_summary text, p_count integer default null)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.activity_log (pharmacy_id, actor_id, actor_name, action, entity_type, entity_id, summary, item_count)
  select p.id, auth.uid(),
         coalesce((select m.display_name from public.members m where m.pharmacy_id = p.id and m.user_id = auth.uid()),
                  case when private.is_admin() then 'Platform admin' when auth.uid() is null then 'Customer or system' else 'Unknown' end),
         p_action, p_entity, coalesce(p_entity_id, ''), p_summary, p_count
  from public.pharmacies p where p.id = p_pharmacy
$$;

-- Stops a function early, with words the app can show.
create function private.require(p_pharmacy uuid, p_owner boolean, p_paid boolean) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_pharmacy is null or p_pharmacy not in (select private.my_pharmacies()) then
    raise exception 'You don’t have access to this pharmacy.' using errcode = '42501';
  end if;
  if p_owner and p_pharmacy not in (select private.owned_pharmacies()) then
    raise exception 'Only the owner can do this.' using errcode = '42501';
  end if;
  if p_paid and p_pharmacy not in (select private.paid_pharmacies()) then
    raise exception 'The plan has ended. Renew it to make changes.' using errcode = '42501';
  end if;
end $$;

-- Same list as missingDetails() in src/lib/disclosures.ts. Keep the two together.
create function private.missing_details(p_pharmacy uuid, p_with_stock boolean) returns text[]
language sql stable security definer set search_path = ''
as $$
  select array_remove(array[
    case when btrim(s.licence_title) = '' then 'title on the licence' end,
    case when btrim(s.entity_type) = '' then 'type of business' end,
    case when btrim(s.form_20_number) = '' then 'Form 20 number' end,
    case when btrim(s.licence_holder_name) = '' then 'licence holder' end,
    case when btrim(s.premises_address) = '' then 'licensed address' end,
    case when btrim(s.revenue_district) = '' then 'district' end,
    case when s.entity_type in ('pvt_ltd', 'ltd') and btrim(s.cin_number) = '' then 'CIN' end,
    case when s.entity_type in ('pvt_ltd', 'ltd') and btrim(s.phone) = '' then 'phone' end,
    case when s.entity_type in ('pvt_ltd', 'ltd') and btrim(s.email) = '' then 'email' end,
    case when s.licence_title <> 'Drugstore' and btrim(p.full_name) = '' then 'pharmacist’s name' end,
    case when s.licence_title <> 'Drugstore' and btrim(p.registration_number) = '' then 'pharmacist’s registration number' end,
    case when s.licence_title <> 'Drugstore' and btrim(p.photo_path) = '' then 'pharmacist’s photo' end,
    case when p_with_stock and not exists (select 1 from public.medicines m where m.pharmacy_id = s.pharmacy_id) then 'stock list'
         when p_with_stock and s.stock_last_updated_at is null then 'someone to confirm the stock list' end
  ], null)
  from public.store_profiles s join public.pharmacists p on p.pharmacy_id = s.pharmacy_id
  where s.pharmacy_id = p_pharmacy
$$;

-- A code a customer can read out, and long enough that nobody can guess someone else's.
create function private.new_reference(p_prefix text) returns text
language sql volatile set search_path = ''
as $$
  select p_prefix || '-' || to_char(private.today(), 'YYYY') || '-' ||
         string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', get_byte(b.bytes, i) % 31 + 1, 1), '' order by i)
  from (select uuid_send(gen_random_uuid()) as bytes) b, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as i
$$;

-- ---------------------------------------------------------------------------------------------
-- Things the database does by itself
-- ---------------------------------------------------------------------------------------------

create function private.touch() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;

create trigger touch before update on public.plans for each row execute function private.touch();
create trigger touch before update on public.store_profiles for each row execute function private.touch();
create trigger touch before update on public.pharmacists for each row execute function private.touch();
create trigger touch before update on public.medicines for each row execute function private.touch();

-- Runs for store_profiles and pharmacists.
create function private.after_details_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_missing text[];
  v_changed text;
begin
  if exists (select 1 from public.pharmacies where id = new.pharmacy_id and published_at is not null) then
    v_missing := private.missing_details(new.pharmacy_id, false);
    if cardinality(v_missing) > 0 then
      raise exception 'The page is live, so these can’t be blank: %. Take the page down first.', array_to_string(v_missing, ', ')
        using errcode = 'check_violation';
    end if;
  end if;

  select string_agg(n.key, ', ' order by n.key) into v_changed
  from jsonb_each(to_jsonb(new)) n join jsonb_each(to_jsonb(old)) o on o.key = n.key and o.value is distinct from n.value
  -- Confirming stock and signing the audit write their own entries.
  where n.key not in ('updated_at', 'stock_last_updated_at', 'stock_confirmed_by', 'dark_pattern_audit_completed_at', 'dark_pattern_audit_state');
  if v_changed is not null then
    if tg_table_name = 'pharmacists' then
      perform private.log(new.pharmacy_id, 'PHARMACIST_UPDATED', 'pharmacist', '', 'Changed the pharmacist’s details: ' || v_changed || '.');
    else
      perform private.log(new.pharmacy_id, 'STORE_UPDATED', 'store', '', 'Changed the store details: ' || v_changed || '.');
    end if;
  end if;
  return null;
end $$;

create trigger after_change after update on public.store_profiles for each row execute function private.after_details_change();
create trigger after_change after update on public.pharmacists for each row execute function private.after_details_change();

-- One entry per change, however many medicines it touched.
create function private.log_stock() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  v_verb text := case tg_op when 'INSERT' then 'Added' when 'UPDATE' then 'Updated' else 'Removed' end;
begin
  for r in select pharmacy_id, count(*)::integer as n, min(brand_name) as brand, min(sku_code) as sku from changed group by pharmacy_id loop
    perform private.log(r.pharmacy_id, 'STOCK_' || upper(v_verb), 'stock', case when r.n = 1 then r.sku else '' end,
      v_verb || ' ' || case when r.n = 1 then r.brand || ' (' || r.sku || ')' else r.n || ' medicines' end || '.', r.n);
  end loop;
  return null;
end $$;

create trigger log_insert after insert on public.medicines referencing new table as changed for each statement execute function private.log_stock();
create trigger log_update after update on public.medicines referencing new table as changed for each statement execute function private.log_stock();
create trigger log_delete after delete on public.medicines referencing old table as changed for each statement execute function private.log_stock();

create function private.log_people() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform private.log(old.pharmacy_id, 'MEMBER_REMOVED', 'people', old.user_id::text, 'Removed ' || old.display_name || ' (' || old.role || ').');
  elsif tg_op = 'INSERT' then
    perform private.log(new.pharmacy_id, 'MEMBER_JOINED', 'people', new.user_id::text, new.display_name || ' joined as ' || new.role || '.');
  elsif new.is_pharmacist is distinct from old.is_pharmacist then
    perform private.log(new.pharmacy_id, 'PHARMACIST_MARK', 'people', new.user_id::text,
      new.display_name || case when new.is_pharmacist then ' can now approve orders.' else ' can no longer approve orders.' end);
  end if;
  return null;
end $$;
create trigger log_people after insert or update or delete on public.members for each row execute function private.log_people();

create function private.log_plan() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.log(new.pharmacy_id, 'PLAN_CHANGED', 'tier', new.tier, 'Plan set to ' || new.tier || ', paid until ' || to_char(new.paid_until, 'DD Mon YYYY') || '.');
  return null;
end $$;
create trigger log_plan after insert or update on public.plans for each row execute function private.log_plan();

create function private.log_inquiry_status() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status and new.status <> 'withdrawn' then
    perform private.log(new.pharmacy_id, 'INQUIRY_STATUS', 'inquiry', new.reference_code, 'Question marked ' || new.status || '.');
  end if;
  return null;
end $$;
create trigger log_status after update on public.inquiries for each row execute function private.log_inquiry_status();

-- ---------------------------------------------------------------------------------------------
-- Visitors: only live pages, and only the columns a customer should see
-- ---------------------------------------------------------------------------------------------

grant usage on schema private to anon, authenticated;

grant select (id, slug, published_at) on public.pharmacies to anon;
create policy "Visitors see live pharmacies" on public.pharmacies for select to anon
  using (id in (select private.live_pharmacies()));

-- The package decides whether questions and delivery show. The paid date stays private.
grant select (pharmacy_id, tier) on public.plans to anon;
create policy "Visitors see a live pharmacy's package" on public.plans for select to anon
  using (pharmacy_id in (select private.live_pharmacies()));

-- Everything except the name of the person who confirmed the stock.
grant select (pharmacy_id, store_name, licence_title, entity_type, cin_number, gstin, fssai_number, form_20_number, form_21_number,
  licence_holder_name, licensing_authority, premises_address, revenue_district, state_name, pincode, phone, fax, email,
  registered_rx_email, operating_hours, hospital_ptr_ptc_mode, stock_last_updated_at, site_url, grievance_officer_name,
  grievance_officer_designation, grievance_officer_email, grievance_officer_phone, nch_partner_id, dark_pattern_audit_state,
  dark_pattern_audit_completed_at, return_policy) on public.store_profiles to anon;
create policy "Visitors see live store details" on public.store_profiles for select to anon
  using (pharmacy_id in (select private.live_pharmacies()));

grant select (pharmacy_id, full_name, qualification, council_name, registration_number, registration_valid_upto, duty_hours,
  photo_path, is_in_charge) on public.pharmacists to anon;
create policy "Visitors see a live pharmacy's pharmacist" on public.pharmacists for select to anon
  using (pharmacy_id in (select private.live_pharmacies()));

-- Not the exact quantity or the trade prices. hospital_prices() gives those when the owner shows them.
grant select (id, pharmacy_id, sku_code, brand_name, generic_name, manufacturer, dosage_form, strength, pack_size, category,
  schedule_class, is_alcohol_gt_12_pct_gt_30ml, is_pregabalin, stock_status, mrp, prior_price_30d, selling_price,
  dpco_ceiling_price, gst_rate, hsn_code, net_quantity_lmpc, unit_sale_price, country_of_origin, is_imported, importer_details,
  best_before_date, return_shipping_cost, description, warning_note, updated_at) on public.medicines to anon;
-- Banned combinations and expired stock never reach a customer.
create policy "Visitors see sellable stock of live pharmacies" on public.medicines for select to anon
  using (pharmacy_id in (select private.live_pharmacies()) and not is_banned_fdc
         and (best_before_date is null or best_before_date >= (select private.today())));

-- ---------------------------------------------------------------------------------------------
-- Signed-in people: only their own pharmacies
-- ---------------------------------------------------------------------------------------------

grant select on public.platform_admins to authenticated;
create policy "Admins can see that they are one" on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.pharmacies to authenticated;
create policy "Members see their pharmacy" on public.pharmacies for select to authenticated
  using (id in (select private.my_pharmacies()) or (select private.is_admin()));

grant select, update (tier, paid_until) on public.plans to authenticated;
create policy "Members see their plan" on public.plans for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) or (select private.is_admin()));
create policy "Only an admin changes a plan" on public.plans for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- People. Removing access never depends on payment.
grant select, delete, update (display_name, is_pharmacist) on public.members to authenticated;
create policy "Members see who has access" on public.members for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) or (select private.is_admin()));
create policy "Owners name people and mark the pharmacist" on public.members for update to authenticated
  using (pharmacy_id in (select private.owned_pharmacies())) with check (pharmacy_id in (select private.owned_pharmacies()));
create policy "Owners remove staff, admins remove anyone" on public.members for delete to authenticated
  using ((role = 'staff' and pharmacy_id in (select private.owned_pharmacies())) or (select private.is_admin()));

grant select, delete, insert (pharmacy_id, email, role) on public.invitations to authenticated;
create policy "Owners and admins see invitations" on public.invitations for select to authenticated
  using (pharmacy_id in (select private.owned_pharmacies()) or (select private.is_admin()));
create policy "Owners invite staff, admins invite anyone" on public.invitations for insert to authenticated
  with check ((role = 'staff' and pharmacy_id in (select private.owned_pharmacies())) or (select private.is_admin()));
create policy "Owners cancel staff invitations, admins cancel any" on public.invitations for delete to authenticated
  using ((role = 'staff' and pharmacy_id in (select private.owned_pharmacies())) or (select private.is_admin()));

-- Details. The confirmed stock date and the signed audit date are not in the list on purpose.
grant select, update (store_name, licence_title, entity_type, cin_number, gstin, fssai_number, form_20_number, form_21_number,
  licence_holder_name, licensing_authority, premises_address, revenue_district, state_name, pincode, phone, fax, email,
  registered_rx_email, operating_hours, hospital_ptr_ptc_mode, site_url, grievance_officer_name, grievance_officer_designation,
  grievance_officer_email, grievance_officer_phone, nch_partner_id, dark_pattern_audit_state, return_policy)
  on public.store_profiles to authenticated;
create policy "Members see their store details" on public.store_profiles for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) or (select private.is_admin()));
create policy "Owners edit store details while paid" on public.store_profiles for update to authenticated
  using (pharmacy_id in (select private.owned_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()))
  with check (pharmacy_id in (select private.owned_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()));

grant select, update (full_name, qualification, council_name, registration_number, registration_valid_upto, duty_hours, photo_path,
  is_in_charge) on public.pharmacists to authenticated;
create policy "Members see their pharmacist" on public.pharmacists for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) or (select private.is_admin()));
create policy "Owners edit the pharmacist while paid" on public.pharmacists for update to authenticated
  using (pharmacy_id in (select private.owned_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()))
  with check (pharmacy_id in (select private.owned_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()));

grant select, delete,
  insert (pharmacy_id, sku_code, brand_name, generic_name, manufacturer, dosage_form, strength, pack_size, category, schedule_class,
    is_banned_fdc, is_alcohol_gt_12_pct_gt_30ml, is_pregabalin, stock_status, quantity_available, mrp, prior_price_30d, selling_price,
    ptr, ptc, dpco_ceiling_price, gst_rate, hsn_code, net_quantity_lmpc, unit_sale_price, country_of_origin, importer_details,
    best_before_date, return_shipping_cost, description, warning_note),
  update (sku_code, brand_name, generic_name, manufacturer, dosage_form, strength, pack_size, category, schedule_class,
    is_banned_fdc, is_alcohol_gt_12_pct_gt_30ml, is_pregabalin, stock_status, quantity_available, mrp, prior_price_30d, selling_price,
    ptr, ptc, dpco_ceiling_price, gst_rate, hsn_code, net_quantity_lmpc, unit_sale_price, country_of_origin, importer_details,
    best_before_date, return_shipping_cost, description, warning_note)
  on public.medicines to authenticated;
create policy "Members see their stock" on public.medicines for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()));
create policy "Members add stock while paid" on public.medicines for insert to authenticated
  with check (pharmacy_id in (select private.my_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()));
create policy "Members edit stock while paid" on public.medicines for update to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()))
  with check (pharmacy_id in (select private.my_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()));
create policy "Members remove stock while paid" on public.medicines for delete to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) and pharmacy_id in (select private.paid_pharmacies()));

-- Customers' details: the pharmacy's own people only, not platform admins. Never deleted through the API.
-- Answering stays possible after a plan ends, so nobody who wrote in is left waiting.
grant select, update (status) on public.inquiries to authenticated;
create policy "Members read their questions" on public.inquiries for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()));
create policy "Members update a question unless consent was withdrawn" on public.inquiries for update to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) and status <> 'withdrawn')
  with check (pharmacy_id in (select private.my_pharmacies()) and status <> 'withdrawn');

grant select on public.rx_orders to authenticated;
create policy "Members read their orders" on public.rx_orders for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()));

grant select on public.activity_log to authenticated;
create policy "Members read their activity" on public.activity_log for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()));

-- ---------------------------------------------------------------------------------------------
-- Actions for signed-in people
-- ---------------------------------------------------------------------------------------------

create function public.admin_create_pharmacy(p_slug text, p_store_name text, p_owner_email text, p_tier text, p_paid_until date)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  insert into public.pharmacies (slug) values (lower(btrim(p_slug))) returning id into v_id;
  insert into public.store_profiles (pharmacy_id, store_name) values (v_id, btrim(p_store_name));
  insert into public.pharmacists (pharmacy_id) values (v_id);
  insert into public.plans (pharmacy_id, tier, paid_until) values (v_id, p_tier, p_paid_until);
  insert into public.invitations (pharmacy_id, email, role) values (v_id, lower(btrim(p_owner_email)), 'owner');
  return v_id;
end $$;

-- For a fake or unlicensed pharmacy. Hides the page and closes its forms until an admin lifts it.
create function public.admin_set_suspended(p_pharmacy uuid, p_suspended boolean, p_reason text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Say why. The owner sees this in Activity.' using errcode = 'check_violation';
  end if;
  update public.pharmacies set suspended_at = case when p_suspended then now() end
  where id = p_pharmacy and (suspended_at is not null) <> p_suspended;
  if found then
    perform private.log(p_pharmacy, case when p_suspended then 'SUSPENDED' else 'RESTORED' end, 'store', '',
      case when p_suspended then 'Page taken down by the platform: ' else 'Page restored by the platform: ' end || btrim(p_reason));
  end if;
end $$;

-- Joins every pharmacy that invited this person's email address. Returns how many.
create function public.accept_invitations(p_display_name text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text;
  v_count integer;
begin
  select lower(u.email) into v_email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  -- The sign-in must have used an emailed code. A password proves nothing about who owns the inbox.
  if v_email is null or not coalesce(auth.jwt() -> 'amr' @> '[{"method": "otp"}]', false) then
    raise exception 'Sign in with the code we email you first.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_display_name, ''))) < 2 then
    raise exception 'Enter your name.' using errcode = 'check_violation';
  end if;

  with accepted as (
    update public.invitations set accepted_at = now()
    where email = v_email and accepted_at is null and expires_at > now()
    returning pharmacy_id, role
  ), joined as (
    insert into public.members as m (pharmacy_id, user_id, role, display_name)
    select pharmacy_id, auth.uid(), role, btrim(p_display_name) from accepted
    on conflict (pharmacy_id, user_id) do update
      set role = case when excluded.role = 'owner' then 'owner' else m.role end
    returning 1
  )
  select count(*) into v_count from joined;
  return v_count;
end $$;

create function public.publish_pharmacy(p_pharmacy uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_missing text[];
begin
  perform private.require(p_pharmacy, true, true);
  v_missing := private.missing_details(p_pharmacy, true);
  if cardinality(v_missing) > 0 then
    raise exception 'Still missing: %.', array_to_string(v_missing, ', ') using errcode = 'check_violation';
  end if;
  update public.pharmacies set published_at = now() where id = p_pharmacy and published_at is null;
  if found then perform private.log(p_pharmacy, 'PUBLISHED', 'store', '', 'Put the page live.'); end if;
end $$;

create function public.unpublish_pharmacy(p_pharmacy uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require(p_pharmacy, true, false);
  update public.pharmacies set published_at = null where id = p_pharmacy and published_at is not null;
  if found then perform private.log(p_pharmacy, 'UNPUBLISHED', 'store', '', 'Took the page down.'); end if;
end $$;

-- The only way to move the public stock date.
create function public.confirm_stock(p_pharmacy uuid, p_checked_by text) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  perform private.require(p_pharmacy, false, true);
  if length(btrim(coalesce(p_checked_by, ''))) < 2 then
    raise exception 'Enter who checked the stock.' using errcode = 'check_violation';
  end if;
  select count(*) into v_count from public.medicines where pharmacy_id = p_pharmacy;
  if v_count = 0 then
    raise exception 'Add your stock list first.' using errcode = 'check_violation';
  end if;
  update public.store_profiles set stock_last_updated_at = now(), stock_confirmed_by = btrim(p_checked_by) where pharmacy_id = p_pharmacy;
  perform private.log(p_pharmacy, 'STOCK_CONFIRMED', 'stock', '',
    btrim(p_checked_by) || ' checked the stock list against the shelf, ' || v_count || ' medicines.', v_count);
  return now();
end $$;

create function public.sign_yearly_audit(p_pharmacy uuid, p_checks jsonb) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare v_all jsonb;
begin
  perform private.require(p_pharmacy, true, true);
  select jsonb_object_agg('dp-' || lpad(n::text, 2, '0'), true) into v_all from generate_series(1, 13) n;
  if not coalesce(p_checks @> v_all, false) then
    raise exception 'Tick all 13 checks first.' using errcode = 'check_violation';
  end if;
  update public.store_profiles set dark_pattern_audit_state = v_all, dark_pattern_audit_completed_at = now() where pharmacy_id = p_pharmacy;
  perform private.log(p_pharmacy, 'DARK_PATTERN_AUDIT', 'compliance', '', 'Signed the yearly audit.');
  return now();
end $$;

-- ---------------------------------------------------------------------------------------------
-- Actions for customers
-- ---------------------------------------------------------------------------------------------

-- The pharmacy's id if it takes questions (or delivery orders) right now. Same rules as AppProvider.
create function private.open_pharmacy(p_slug text, p_delivery boolean) returns uuid
language sql stable security definer set search_path = ''
as $$
  select p.id
  from public.pharmacies p
  join public.plans l on l.pharmacy_id = p.id
  join public.store_profiles s on s.pharmacy_id = p.id
  join public.pharmacists f on f.pharmacy_id = p.id
  where p.slug = lower(btrim(p_slug)) and p.published_at is not null and p.suspended_at is null and l.paid_until >= private.today()
    and btrim(s.grievance_officer_name) <> '' and btrim(s.grievance_officer_phone) <> '' and btrim(s.grievance_officer_email) <> ''
    and case when p_delivery
          then l.tier = 'pro' and btrim(f.full_name) <> '' and btrim(s.revenue_district) <> ''
               and btrim(s.registered_rx_email) <> '' and btrim(s.return_policy) <> ''
          else l.tier in ('growth', 'pro') end
$$;

create function public.submit_inquiry(p_slug text, p_topic text, p_submitted_for text, p_name text, p_phone text, p_email text,
  p_query text, p_preferred_contact text, p_notes text, p_consent_language text, p_consent boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_pharmacy uuid := private.open_pharmacy(p_slug, false);
  v_row public.inquiries;
begin
  if v_pharmacy is null then
    raise exception 'This pharmacy doesn’t take questions online.' using errcode = 'check_violation';
  end if;
  if p_consent is not true then
    raise exception 'Tick the box to give your consent.' using errcode = 'check_violation';
  end if;
  insert into public.inquiries (pharmacy_id, reference_code, topic, submitted_for, patient_name, phone, email, medicine_query,
    preferred_contact, notes, consent_language, consent_given, consent_notice_version)
  values (v_pharmacy, private.new_reference('INQ'), p_topic, p_submitted_for, btrim(p_name), btrim(p_phone), btrim(coalesce(p_email, '')),
    btrim(p_query), p_preferred_contact, btrim(coalesce(p_notes, '')), p_consent_language, true, 'DPDP-2026-v1')
  returning * into v_row;
  perform private.log(v_pharmacy, 'INQUIRY_SUBMITTED', 'inquiry', v_row.reference_code,
    case when p_topic = 'complaint' then 'Complaint' else 'Question' end || ' received with consent.');
  return jsonb_build_object('reference_code', v_row.reference_code, 'created_at', v_row.created_at);
end $$;

-- Works whether or not the page is still live. Consent can always be taken back.
create function public.withdraw_inquiry(p_slug text, p_reference text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_row public.inquiries;
begin
  select i.* into v_row from public.inquiries i join public.pharmacies p on p.id = i.pharmacy_id
  where p.slug = lower(btrim(p_slug)) and i.reference_code = upper(btrim(p_reference)) for update of i;
  if v_row.id is null then return false; end if;
  if v_row.status <> 'withdrawn' then
    update public.inquiries set status = 'withdrawn' where id = v_row.id;
    perform private.log(v_row.pharmacy_id, 'CONSENT_WITHDRAWN', 'inquiry', v_row.reference_code, 'Consent withdrawn. Do not contact this person.');
  end if;
  return true;
end $$;

-- Counter-only, banned or expired. Same rules as isDoorstepEligible() in src/lib/compliance.ts.
create function private.is_counter_only(m public.medicines) returns boolean
language sql stable set search_path = ''
as $$
  select m.schedule_class in ('H1', 'X', 'NDPS') or m.is_pregabalin or m.is_alcohol_gt_12_pct_gt_30ml or m.is_banned_fdc
         or coalesce(m.best_before_date < private.today(), false)
$$;

-- p_items is [{"medicine_id": "…", "quantity": 1}]. Prices come from the stock list, never from the browser.
-- p_expected_total is what the customer saw; if the price changed since, they must look again.
create function public.submit_order(p_slug text, p_items jsonb, p_expected_total numeric, p_submitted_for text, p_name text,
  p_address text, p_phone text, p_email text, p_district text, p_rx_type text, p_rx_issue_date date, p_prescriber_name text,
  p_prescriber_reg_no text, p_rx_file_name text, p_no_substitution boolean, p_consent_language text, p_consent boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_pharmacy uuid := private.open_pharmacy(p_slug, true);
  v_district text;
  v_line record;
  v_m public.medicines;
  v_items jsonb := '[]';
  v_mrp numeric := 0;
  v_total numeric := 0;
  v_return numeric := 0;
  v_rx boolean := false;
  v_days integer;
  v_id uuid := gen_random_uuid();
  v_row public.rx_orders;
begin
  if v_pharmacy is null then
    raise exception 'This pharmacy doesn’t take delivery orders online.' using errcode = 'check_violation';
  end if;
  if p_consent is not true then
    raise exception 'Tick the box to give your consent.' using errcode = 'check_violation';
  end if;
  select revenue_district into v_district from public.store_profiles where pharmacy_id = v_pharmacy;
  if lower(btrim(coalesce(p_district, ''))) <> lower(btrim(v_district)) then
    raise exception 'We can deliver only within %.', v_district using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Add between 1 and 30 medicines.' using errcode = 'check_violation';
  end if;

  for v_line in
    select medicine_id, sum(quantity) as quantity, bool_or(quantity is null or quantity < 1) as bad
    from jsonb_to_recordset(p_items) as x(medicine_id uuid, quantity integer) group by medicine_id
  loop
    select * into v_m from public.medicines where id = v_line.medicine_id and pharmacy_id = v_pharmacy;
    if v_m.id is null then
      raise exception 'One of the medicines is no longer listed. Remove it to continue.' using errcode = 'check_violation';
    end if;
    if private.is_counter_only(v_m) or v_m.stock_status = 'out_of_stock' or v_m.selling_price is null or v_m.return_shipping_cost is null then
      raise exception '% can’t be ordered online. Remove it to continue.', v_m.brand_name using errcode = 'check_violation';
    end if;
    if v_line.bad or v_line.quantity > (case when v_m.quantity_available > 0 then least(v_m.quantity_available, 50) else 10 end) then
      raise exception 'That quantity of % isn’t available.', v_m.brand_name using errcode = 'check_violation';
    end if;
    v_rx := v_rx or v_m.schedule_class <> 'OTC';
    v_mrp := v_mrp + v_m.mrp * v_line.quantity;
    v_total := v_total + v_m.selling_price * v_line.quantity;
    v_return := greatest(v_return, v_m.return_shipping_cost);
    v_items := v_items || jsonb_build_object('medicine_id', v_m.id, 'sku_code', v_m.sku_code, 'brand_name', v_m.brand_name,
      'generic_name', v_m.generic_name, 'quantity', v_line.quantity, 'unit_mrp', v_m.mrp, 'unit_price', v_m.selling_price,
      'prior_price_30d', v_m.prior_price_30d, 'schedule_class', v_m.schedule_class, 'country_of_origin', v_m.country_of_origin,
      'best_before_date', v_m.best_before_date, 'net_quantity_lmpc', v_m.net_quantity_lmpc);
  end loop;

  if v_total is distinct from p_expected_total then
    raise exception 'A price changed. Check the new total, then send again.' using errcode = 'check_violation';
  end if;

  if v_rx then
    v_days := case p_rx_type when 'chronic' then 30 when 'acute' then 7 end;
    if v_days is null or p_rx_issue_date is null then
      raise exception 'Enter what the prescription is for and its date.' using errcode = 'check_violation';
    elsif p_rx_issue_date > private.today() then
      raise exception 'The prescription date is in the future.' using errcode = 'check_violation';
    elsif private.today() - p_rx_issue_date > v_days then
      raise exception 'This prescription is too old. We can accept it up to % days after it was written.', v_days using errcode = 'check_violation';
    end if;
  end if;

  insert into public.rx_orders (id, pharmacy_id, order_code, submitted_for, patient_name, patient_address, patient_phone, patient_email,
    delivery_district, needs_prescription, rx_type, rx_issue_date, prescriber_name, prescriber_reg_no, rx_file_name, rx_upload_path,
    items, total_mrp, total_payable, return_shipping_cost, no_substitution_acknowledged, consent_language, consent_given, retention_until)
  values (v_id, v_pharmacy, private.new_reference('RX'), p_submitted_for, btrim(p_name), btrim(p_address), btrim(p_phone), btrim(p_email),
    v_district, v_rx, case when v_rx then p_rx_type end, case when v_rx then p_rx_issue_date end,
    case when v_rx then btrim(coalesce(p_prescriber_name, '')) else '' end, case when v_rx then btrim(coalesce(p_prescriber_reg_no, '')) else '' end,
    case when v_rx then btrim(coalesce(p_rx_file_name, '')) else '' end,
    case when v_rx then v_pharmacy || '/' || v_id || '/' || gen_random_uuid() end,
    v_items, v_mrp, v_total, v_return, coalesce(p_no_substitution, false), p_consent_language, true, (private.today() + interval '5 years')::date)
  returning * into v_row;
  perform private.log(v_pharmacy, 'RX_ORDER_SUBMITTED', 'rx_order', v_row.order_code, 'Home delivery order received. Waiting for the pharmacist.',
    jsonb_array_length(v_items));
  return jsonb_build_object('order_code', v_row.order_code, 'created_at', v_row.created_at, 'items', v_row.items, 'total_mrp', v_row.total_mrp,
    'total_payable', v_row.total_payable, 'return_shipping_cost', v_row.return_shipping_cost, 'rx_upload_path', v_row.rx_upload_path);
end $$;

-- Approving needs the pharmacist's own login. Rejecting needs any member and a reason.
create function public.review_order(p_order uuid, p_decision text, p_checklist jsonb, p_reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_o public.rx_orders;
  v_f public.pharmacists;
  v_needed text[];
  v_name text;
  v_blocked text;
begin
  select * into v_o from public.rx_orders where id = p_order for update;
  perform private.require(v_o.pharmacy_id, false, false);
  if v_o.verification_status <> 'pending' then
    raise exception 'This order was already %.', v_o.verification_status using errcode = 'check_violation';
  end if;
  select display_name into v_name from public.members where pharmacy_id = v_o.pharmacy_id and user_id = auth.uid();

  if p_decision = 'rejected' then
    if length(btrim(coalesce(p_reason, ''))) < 3 then
      raise exception 'Say why the order is rejected.' using errcode = 'check_violation';
    end if;
  elsif p_decision = 'approved' then
    if not exists (select 1 from public.members where pharmacy_id = v_o.pharmacy_id and user_id = auth.uid() and is_pharmacist) then
      raise exception 'Only the registered pharmacist can approve an order.' using errcode = '42501';
    end if;
    select * into v_f from public.pharmacists where pharmacy_id = v_o.pharmacy_id;
    if btrim(v_f.full_name) = '' or btrim(v_f.registration_number) = '' then
      raise exception 'Add the pharmacist’s name and registration number first.' using errcode = 'check_violation';
    end if;
    if v_f.registration_valid_upto < private.today() then
      raise exception 'The pharmacist’s registration has expired.' using errcode = 'check_violation';
    end if;
    v_name := btrim(v_f.full_name) || ' (' || btrim(v_f.registration_number) || ')';
    v_needed := array['patientIdentityVerified', 'notExcludedSchedule'];
    if v_o.needs_prescription then
      v_needed := v_needed || array['prescriberIdentityVerified', 'rxDateWithinLimit', 'dosageAndQtyLegible', 'noSubstitutionLocked'];
      if not exists (select 1 from storage.objects where bucket_id = 'prescriptions' and name = v_o.rx_upload_path) then
        raise exception 'No prescription was uploaded.' using errcode = 'check_violation';
      end if;
    end if;
    if exists (select 1 from unnest(v_needed) k where p_checklist -> k is distinct from 'true'::jsonb) then
      raise exception 'Finish every check first.' using errcode = 'check_violation';
    end if;
    -- The rules or the stock may have changed since the order was sent.
    select string_agg(m.brand_name, ', ') into v_blocked
    from jsonb_to_recordset(v_o.items) as x(medicine_id uuid) join public.medicines m on m.id = x.medicine_id
    where private.is_counter_only(m);
    if v_blocked is not null then
      raise exception '% can be sold only at the counter, or not at all.', v_blocked using errcode = 'check_violation';
    end if;
  else
    raise exception 'Choose approved or rejected.' using errcode = 'check_violation';
  end if;

  update public.rx_orders set verification_status = p_decision, verified_by = v_name, verified_by_user = auth.uid(), verified_at = now(),
    rule_65_checklist = coalesce(p_checklist, '{}'), rejection_reason = case when p_decision = 'rejected' then btrim(p_reason) end
  where id = p_order;
  perform private.log(v_o.pharmacy_id, case when p_decision = 'approved' then 'RX_APPROVED' else 'RX_REJECTED' end, 'rx_order', v_o.order_code,
    case when p_decision = 'approved' then 'Order approved by ' || v_name || '.' else 'Order rejected: ' || btrim(p_reason) end);
end $$;

-- Trade prices, only where the owner chose to show them.
create function public.hospital_prices(p_slug text) returns table (medicine_id uuid, ptr numeric, ptc numeric)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.ptr, m.ptc
  from public.pharmacies p
  join public.store_profiles s on s.pharmacy_id = p.id and s.hospital_ptr_ptc_mode
  join public.medicines m on m.pharmacy_id = p.id
  where p.slug = lower(btrim(p_slug)) and p.id in (select private.live_pharmacies())
    and not m.is_banned_fdc and (m.best_before_date is null or m.best_before_date >= private.today())
$$;

-- ---------------------------------------------------------------------------------------------
-- Who may call what. Postgres lets everyone call a new function, so close them all first.
-- ---------------------------------------------------------------------------------------------

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'private'::regnamespace
       or (p.pronamespace = 'public'::regnamespace and p.proname in ('admin_create_pharmacy', 'admin_set_suspended', 'accept_invitations', 'publish_pharmacy',
           'unpublish_pharmacy', 'confirm_stock', 'sign_yearly_audit', 'submit_inquiry', 'withdraw_inquiry', 'submit_order',
           'review_order', 'hospital_prices'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- Needed by the policies above.
grant execute on function private.today(), private.live_pharmacies() to anon, authenticated;
grant execute on function private.is_admin(), private.my_pharmacies(), private.owned_pharmacies(), private.paid_pharmacies() to authenticated;

grant execute on function public.admin_create_pharmacy, public.admin_set_suspended, public.accept_invitations, public.publish_pharmacy, public.unpublish_pharmacy,
  public.confirm_stock, public.sign_yearly_audit, public.review_order to authenticated;
grant execute on function public.submit_inquiry, public.withdraw_inquiry, public.submit_order, public.hospital_prices to anon, authenticated;
