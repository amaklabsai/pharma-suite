-- Every stock file brought in, and every time someone checked the list against the shelf.
-- Written by import_stock() and confirm_stock() only; nobody can edit it.
create table public.stock_updates (
  id bigint generated always as identity primary key,
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  kind text not null check (kind in ('file', 'check')),
  -- Who was signed in, and for a check also the person who looked at the shelf.
  actor_name text not null,
  checked_by varchar(120) not null default '',
  -- How many medicines were on the list afterwards.
  medicine_count integer not null,
  -- About a file. "matching" says which heading in it held which detail, so the next one is read the same way.
  file_name varchar(200) not null default '',
  matching jsonb,
  added integer not null default 0,
  updated integer not null default 0,
  sold_out integer not null default 0,
  removed integer not null default 0,
  left_out integer not null default 0,
  -- The list as it was checked: [code, name, status, quantity, MRP, selling price] for each medicine. No price is null.
  -- Only the last check of a day keeps one, for a year.
  list jsonb,
  has_list boolean not null generated always as (list is not null) stored,
  created_at timestamptz not null default now()
);
create index stock_updates_by_pharmacy on public.stock_updates (pharmacy_id, created_at desc);

alter table public.stock_updates enable row level security;
revoke all on table public.stock_updates from public, anon, authenticated;
revoke all on sequence public.stock_updates_id_seq from public, anon, authenticated;
grant select on public.stock_updates to authenticated;
create policy "Members see their stock history" on public.stock_updates for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()));

-- The name the pharmacy knows this person by.
create function private.my_name(p_pharmacy uuid) returns text
language sql stable security definer set search_path = ''
as $$ select coalesce((select display_name from public.members where pharmacy_id = p_pharmacy and user_id = auth.uid()), 'Unknown') $$;
revoke all on function private.my_name from public, anon, authenticated;

-- As before, and now keeps what the file was called and what it changed.
--
-- p_file  {"name": "stock.csv", "columns": {"sku_code": "Item Code"}, "left_out": 3}. The counts of what changed are our own.
drop function public.import_stock(uuid, jsonb, uuid[]);
create function public.import_stock(p_pharmacy uuid, p_rows jsonb, p_remove uuid[] default '{}', p_file jsonb default '{}') returns void
language plpgsql security definer set search_path = ''
-- Postgres can't guess how long the file is, and otherwise compares every row with every other: 8 seconds for 5,000.
set enable_nestloop = off
as $$
declare
  v_expected integer;
  v_updated integer;
  v_added integer;
  v_removed integer;
  v_sold_out integer;
begin
  perform private.require(p_pharmacy, false, true);
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'The stock file could not be read.' using errcode = 'check_violation';
  end if;

  -- Holds back anyone editing the same list until this is done.
  perform 1 from public.medicines where pharmacy_id = p_pharmacy for update;

  delete from public.medicines where pharmacy_id = p_pharmacy and id = any (p_remove);
  get diagnostics v_removed = row_count;

  select count(*) into v_expected from jsonb_array_elements(p_rows) as r (line) where r.line ? 'id';
  select count(*) into v_sold_out
  from jsonb_array_elements(p_rows) as r (line)
  join public.medicines saved on saved.id = (r.line ->> 'id')::uuid and saved.pharmacy_id = p_pharmacy
  where r.line ->> 'stock_status' = 'out_of_stock' and saved.stock_status <> 'out_of_stock';

  update public.medicines m set
    brand_name = n.brand_name, generic_name = n.generic_name, manufacturer = n.manufacturer, dosage_form = n.dosage_form,
    strength = n.strength, pack_size = n.pack_size, category = n.category, schedule_class = n.schedule_class,
    is_banned_fdc = n.is_banned_fdc, is_alcohol_gt_12_pct_gt_30ml = n.is_alcohol_gt_12_pct_gt_30ml, is_pregabalin = n.is_pregabalin,
    stock_status = n.stock_status, quantity_available = n.quantity_available, mrp = n.mrp, prior_price_30d = n.prior_price_30d,
    selling_price = n.selling_price, ptr = n.ptr, ptc = n.ptc, dpco_ceiling_price = n.dpco_ceiling_price, gst_rate = n.gst_rate,
    hsn_code = n.hsn_code, net_quantity_lmpc = n.net_quantity_lmpc, unit_sale_price = n.unit_sale_price,
    country_of_origin = n.country_of_origin, importer_details = n.importer_details, best_before_date = n.best_before_date,
    return_shipping_cost = n.return_shipping_cost, description = n.description, warning_note = n.warning_note
  from (
    -- Starts from the saved medicine, so columns that were not sent keep their value.
    select saved.id as saved_id, f.*
    from jsonb_array_elements(p_rows) as r (line)
    join public.medicines saved on saved.id = (r.line ->> 'id')::uuid and saved.pharmacy_id = p_pharmacy
    cross join lateral jsonb_populate_record(saved, r.line - 'id') f
  ) n
  where m.id = n.saved_id and m.pharmacy_id = p_pharmacy;
  get diagnostics v_updated = row_count;
  if v_updated <> v_expected then
    raise exception 'The stock list changed while you were reading the file.' using errcode = 'unique_violation';
  end if;

  insert into public.medicines (pharmacy_id, sku_code, brand_name, generic_name, manufacturer, dosage_form, strength, pack_size, category,
    schedule_class, is_banned_fdc, is_alcohol_gt_12_pct_gt_30ml, is_pregabalin, stock_status, quantity_available, mrp, prior_price_30d,
    selling_price, ptr, ptc, dpco_ceiling_price, gst_rate, hsn_code, net_quantity_lmpc, unit_sale_price, country_of_origin,
    importer_details, best_before_date, return_shipping_cost, description, warning_note)
  select p_pharmacy, n.sku_code, n.brand_name, n.generic_name, n.manufacturer, n.dosage_form, n.strength, n.pack_size, n.category,
    n.schedule_class, n.is_banned_fdc, n.is_alcohol_gt_12_pct_gt_30ml, n.is_pregabalin, n.stock_status, n.quantity_available, n.mrp, n.prior_price_30d,
    n.selling_price, n.ptr, n.ptc, n.dpco_ceiling_price, n.gst_rate, n.hsn_code, n.net_quantity_lmpc, n.unit_sale_price, n.country_of_origin,
    n.importer_details, n.best_before_date, n.return_shipping_cost, n.description, n.warning_note
  from jsonb_array_elements(p_rows) as r (line)
  cross join lateral jsonb_populate_record(null::public.medicines, r.line) n
  where not (r.line ? 'id');
  get diagnostics v_added = row_count;

  if v_added + v_updated + v_removed > 0 then
    insert into public.stock_updates (pharmacy_id, kind, actor_name, medicine_count, file_name, matching, added, updated, sold_out, removed, left_out)
    select p_pharmacy, 'file', private.my_name(p_pharmacy), (select count(*) from public.medicines where pharmacy_id = p_pharmacy),
      left(coalesce(p_file ->> 'name', ''), 200),
      case when jsonb_typeof(p_file -> 'columns') = 'object' and length((p_file -> 'columns')::text) <= 4000 then p_file -> 'columns' end,
      v_added, v_updated, v_sold_out, v_removed,
      case when p_file ->> 'left_out' ~ '^\d{1,6}$' then (p_file ->> 'left_out')::integer else 0 end;
  end if;
exception when unique_violation then
  -- A code or a medicine is no longer as it was when the file was compared with the list.
  raise exception 'The stock list changed while you were reading the file. Nothing was saved. Close this and choose the file again.'
    using errcode = 'check_violation';
end $$;
revoke all on function public.import_stock from public, anon;
grant execute on function public.import_stock to authenticated;

-- Still the only way to move the public stock date. It now also keeps the list as it was checked.
create or replace function public.confirm_stock(p_pharmacy uuid, p_checked_by text) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
  v_list jsonb;
begin
  perform private.require(p_pharmacy, false, true);
  if length(btrim(coalesce(p_checked_by, ''))) < 2 then
    raise exception 'Enter who checked the stock.' using errcode = 'check_violation';
  end if;
  select count(*), jsonb_agg(jsonb_build_array(sku_code, brand_name, stock_status, quantity_available, mrp, selling_price) order by brand_name, sku_code)
  into v_count, v_list from public.medicines where pharmacy_id = p_pharmacy;
  if v_count = 0 then
    raise exception 'Add your stock list first.' using errcode = 'check_violation';
  end if;
  update public.store_profiles set stock_last_updated_at = now(), stock_confirmed_by = btrim(p_checked_by) where pharmacy_id = p_pharmacy;

  update public.stock_updates set list = null
  where pharmacy_id = p_pharmacy and list is not null
    and ((created_at at time zone 'Asia/Kolkata')::date = private.today() or created_at < now() - interval '1 year');
  insert into public.stock_updates (pharmacy_id, kind, actor_name, checked_by, medicine_count, list)
  values (p_pharmacy, 'check', private.my_name(p_pharmacy), btrim(p_checked_by), v_count, v_list);

  perform private.log(p_pharmacy, 'STOCK_CONFIRMED', 'stock', '',
    btrim(p_checked_by) || ' checked the stock list against the shelf, ' || v_count || ' medicines.', v_count);
  return now();
end $$;
