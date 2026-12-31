-- What customer questions and delivery orders need before real people use them:
--   limits on how many can be sent, because anyone can call these functions without the website
--   deleting questions after the year the privacy notice promises
--   removing someone's details when they withdraw consent, not only hiding them

-- ---------------------------------------------------------------------------------------------
-- Limits on sending
-- ---------------------------------------------------------------------------------------------

-- Internet addresses are personal data. They count for an hour and are gone by the next night at the latest.
create table private.form_senders (
  address inet not null,
  sent_at timestamptz not null default now()
);
create index form_senders_recent on private.form_senders (address, sent_at);
alter table private.form_senders enable row level security;
revoke all on table private.form_senders from public, anon, authenticated;

-- Null when there is none to read. The first header is set by Supabase's own front door, so a sender can't make it up.
create function private.sender_address() returns inet
language plpgsql stable set search_path = ''
as $$
declare
  v_headers jsonb;
  v_address inet;
begin
  v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  v_address := btrim(split_part(coalesce(v_headers ->> 'cf-connecting-ip', v_headers ->> 'x-forwarded-for'), ',', 1))::inet;
  -- One home or phone gets a whole /64 of IPv6 addresses.
  return case when family(v_address) = 6 then network(set_masklen(v_address, 64))::inet else v_address end;
exception when data_exception then
  return null;
end $$;

-- Many phones in India share one address, so that limit is loose. The limit per pharmacy catches a flood from many addresses.
create function private.limit_forms() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_phone text := right(regexp_replace(coalesce(to_jsonb(new) ->> 'phone', to_jsonb(new) ->> 'patient_phone'), '\D', '', 'g'), 10);
  v_address inet := private.sender_address();
  v_same_phone integer;
  v_hour integer;
  v_day integer;
begin
  -- One at a time per pharmacy, so many sent at once are all counted.
  perform pg_advisory_xact_lock(hashtextextended(new.pharmacy_id::text, 0));
  select count(*) filter (where right(regexp_replace(x.phone, '\D', '', 'g'), 10) = v_phone),
         count(*) filter (where x.created_at > now() - interval '1 hour'), count(*)
  into v_same_phone, v_hour, v_day
  from (select i.phone, i.created_at from public.inquiries i where i.pharmacy_id = new.pharmacy_id and i.created_at > now() - interval '1 day'
        union all
        select o.patient_phone, o.created_at from public.rx_orders o where o.pharmacy_id = new.pharmacy_id and o.created_at > now() - interval '1 day') x;
  if v_same_phone >= 5 then
    raise exception 'We already have several messages from this phone number today. Call the pharmacy instead.' using errcode = 'check_violation';
  end if;
  if v_hour >= 60 or v_day >= 300 then
    raise exception 'The pharmacy is getting too many messages right now. Call it, or try again later.' using errcode = 'check_violation';
  end if;
  if v_address is not null then
    delete from private.form_senders where sent_at < now() - interval '1 hour';
    if (select count(*) from private.form_senders where address = v_address) >= 20 then
      raise exception 'Too many messages came from your connection. Call the pharmacy, or try again in an hour.' using errcode = 'check_violation';
    end if;
    insert into private.form_senders (address) values (v_address);
  end if;
  return new;
end $$;
create trigger limit_forms before insert on public.inquiries for each row execute function private.limit_forms();
create trigger limit_forms before insert on public.rx_orders for each row execute function private.limit_forms();

-- ---------------------------------------------------------------------------------------------
-- Tax details stay with the order
-- ---------------------------------------------------------------------------------------------

-- The cash memo needs them, and the medicine may be changed or removed before it is printed.
create function private.add_tax_details() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select jsonb_agg(i.item || jsonb_build_object('gst_rate', m.gst_rate, 'hsn_code', coalesce(m.hsn_code, '')) order by i.n) into new.items
  from jsonb_array_elements(new.items) with ordinality as i(item, n)
  left join public.medicines m on m.id = (i.item ->> 'medicine_id')::uuid;
  return new;
end $$;
create trigger add_tax_details before insert on public.rx_orders for each row execute function private.add_tax_details();

-- ---------------------------------------------------------------------------------------------
-- Which forms are open
-- ---------------------------------------------------------------------------------------------

-- Visitors can't see when a plan ends, so the page asks. A lapsed plan closes the forms while the page stays up.
create function public.open_forms(p_slug text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('questions', private.open_pharmacy(p_slug, false) is not null, 'delivery', private.open_pharmacy(p_slug, true) is not null)
$$;

-- ---------------------------------------------------------------------------------------------
-- Removing details
-- ---------------------------------------------------------------------------------------------

-- Works whether or not the page is still live. The reference and the time stay, to show that consent was given and taken back.
create or replace function public.withdraw_inquiry(p_slug text, p_reference text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_row public.inquiries;
begin
  select i.* into v_row from public.inquiries i join public.pharmacies p on p.id = i.pharmacy_id
  where p.slug = lower(btrim(p_slug)) and i.reference_code = upper(btrim(p_reference)) for update of i;
  if v_row.id is null then return false; end if;
  if v_row.status <> 'withdrawn' then
    update public.inquiries set status = 'withdrawn', patient_name = 'Removed', phone = '0000000000', email = '', medicine_query = 'Removed',
      notes = '', preferred_contact = 'phone'
    where id = v_row.id;
    perform private.log(v_row.pharmacy_id, 'CONSENT_WITHDRAWN', 'inquiry', v_row.reference_code, 'Consent withdrawn. Their details were removed.');
  end if;
  return true;
end $$;

-- Runs every night. Orders and prescriptions must be kept five years, so none are due before 2032.
create function private.delete_old_details() returns void
language sql security definer set search_path = ''
as $$
  delete from public.inquiries where created_at < now() - interval '1 year';
  delete from private.form_senders where sent_at < now() - interval '1 hour';
$$;

revoke all on function private.sender_address(), private.limit_forms(), private.add_tax_details(), private.delete_old_details(), public.open_forms(text)
  from public, anon, authenticated;
grant execute on function public.open_forms(text) to anon, authenticated;

-- 2 am in India. The throwaway test database has no scheduler.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('delete-old-details', '30 20 * * *', 'select private.delete_old_details()');
  end if;
end $$;
