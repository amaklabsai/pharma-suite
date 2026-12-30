-- Two folders for files. Every path starts with the pharmacy's id.
--   pharmacist-photos   shown on the public page
--   prescriptions       private; read only by that pharmacy's people

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pharmacist-photos', 'pharmacist-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('prescriptions', 'prescriptions', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

-- True for the exact path submit_order() gave out, for one hour, while the order waits.
create function private.may_upload_prescription(p_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.rx_orders
    where rx_upload_path = p_name and verification_status = 'pending' and created_at > now() - interval '1 hour')
$$;
revoke all on function private.may_upload_prescription(text) from public;
grant execute on function private.may_upload_prescription(text) to anon, authenticated;

-- There is no update or delete rule, so an uploaded prescription can't be swapped or removed.
create policy "Customers upload their own prescription" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'prescriptions' and private.may_upload_prescription(name));
create policy "Members read their prescriptions" on storage.objects for select to authenticated
  using (bucket_id = 'prescriptions' and split_part(name, '/', 1) in (select id::text from private.my_pharmacies() as id));

create policy "Owners add a pharmacist photo while paid" on storage.objects for insert to authenticated
  with check (bucket_id = 'pharmacist-photos' and split_part(name, '/', 1) in (
    select id::text from private.owned_pharmacies() as id where id in (select private.paid_pharmacies())));
create policy "Owners see their pharmacist photos" on storage.objects for select to authenticated
  using (bucket_id = 'pharmacist-photos' and split_part(name, '/', 1) in (select id::text from private.owned_pharmacies() as id));
create policy "Owners remove their pharmacist photos" on storage.objects for delete to authenticated
  using (bucket_id = 'pharmacist-photos' and split_part(name, '/', 1) in (select id::text from private.owned_pharmacies() as id));
