-- A hospital pharmacy shows PTR, what it paid, and PTC, what the patient pays. PTC is the selling price, so there is only one
-- price for the patient, and the rules on MRP and the ceiling price already cover it.
comment on column public.medicines.ptc is 'Not used. PTC is the selling price.';

alter table public.medicines add constraint ptr_within_mrp check (ptr <= mrp);

-- As before, except that PTC is the selling price.
create or replace function public.hospital_prices(p_slug text) returns table (medicine_id uuid, ptr numeric, ptc numeric)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.ptr, m.selling_price
  from public.pharmacies p
  join public.store_profiles s on s.pharmacy_id = p.id and s.hospital_ptr_ptc_mode
  join public.medicines m on m.pharmacy_id = p.id
  where p.slug = lower(btrim(p_slug)) and p.id in (select private.live_pharmacies())
    and not m.is_banned_fdc and (m.best_before_date is null or m.best_before_date >= private.today())
$$;
