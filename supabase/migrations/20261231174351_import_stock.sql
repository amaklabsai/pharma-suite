-- Brings a reviewed stock file in as one step: all of it, or nothing.
--
-- p_rows    one object per medicine, keyed by column name. With an "id" it changes that medicine, and
--           only the columns given. Without one it is a new medicine.
-- p_remove  the medicines the person agreed to remove. Anything else that is not in the file stays.
create function public.import_stock(p_pharmacy uuid, p_rows jsonb, p_remove uuid[] default '{}') returns void
language plpgsql security definer set search_path = ''
-- Postgres can't guess how long the file is, and otherwise compares every row with every other: 8 seconds for 5,000.
set enable_nestloop = off
as $$
declare
  v_expected integer;
  v_updated integer;
begin
  perform private.require(p_pharmacy, false, true);
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'The stock file could not be read.' using errcode = 'check_violation';
  end if;

  -- Holds back anyone editing the same list until this is done.
  perform 1 from public.medicines where pharmacy_id = p_pharmacy for update;

  delete from public.medicines where pharmacy_id = p_pharmacy and id = any (p_remove);

  select count(*) into v_expected from jsonb_array_elements(p_rows) as r (line) where r.line ? 'id';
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
exception when unique_violation then
  -- A code or a medicine is no longer as it was when the file was compared with the list.
  raise exception 'The stock list changed while you were reading the file. Nothing was saved. Close this and choose the file again.'
    using errcode = 'check_violation';
end $$;

revoke all on function public.import_stock from public, anon;
grant execute on function public.import_stock to authenticated;
