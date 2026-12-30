-- Lets a platform admin read what was done at a pharmacy: plans, people, stock, take-downs.
-- Entries about customers' questions and orders stay with the pharmacy.
create policy "Admins read activity that is not about customers" on public.activity_log for select to authenticated
  using ((select private.is_admin()) and entity_type not in ('inquiry', 'rx_order'));
