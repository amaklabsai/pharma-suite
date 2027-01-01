-- The medicine list contains SNOMED CT terms. The SNOMED CT Affiliate Licence lets DawaReady pass them on only
-- under a sub-licence to each pharmacy (clause 2.1.5), and asks for a register of those (clause 8.8).
-- So a pharmacy gets suggestions once its owner has accepted the terms in src/lib/medicine-terms.ts.

create table public.medicine_list_agreements (
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  terms_version integer not null,
  accepted_by uuid references auth.users (id) on delete set null,
  -- Kept as it was, even after this person leaves the pharmacy.
  accepted_name varchar(120) not null,
  accepted_at timestamptz not null default now(),
  primary key (pharmacy_id, terms_version)
);
create index medicine_list_agreements_accepted_by on public.medicine_list_agreements (accepted_by);

alter table public.medicine_list_agreements enable row level security;
revoke all on public.medicine_list_agreements from anon, authenticated;
grant select (pharmacy_id, terms_version, accepted_name, accepted_at) on public.medicine_list_agreements to authenticated;
create policy "Members see their agreement, admins see all" on public.medicine_list_agreements for select to authenticated
  using (pharmacy_id in (select private.my_pharmacies()) or (select private.is_admin()));

-- Raise this together with TERMS_VERSION in src/lib/medicine-terms.ts when the terms change. Every owner is then asked again.
create function private.medicine_terms_version() returns integer
language sql immutable set search_path = ''
as $$ select 1 $$;

create function public.accept_medicine_terms(p_pharmacy uuid, p_version integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require(p_pharmacy, true, false);
  if p_version is distinct from private.medicine_terms_version() then
    raise exception 'These terms have changed. Reload the page and read them again.' using errcode = 'check_violation';
  end if;
  -- The register has to name each pharmacy and its address.
  if exists (select 1 from public.store_profiles where pharmacy_id = p_pharmacy and (btrim(licence_holder_name) = '' or btrim(premises_address) = '')) then
    raise exception 'Add the licence holder and the licensed address first.' using errcode = 'check_violation';
  end if;
  insert into public.medicine_list_agreements (pharmacy_id, terms_version, accepted_by, accepted_name)
  select p_pharmacy, p_version, auth.uid(), m.display_name from public.members m where m.pharmacy_id = p_pharmacy and m.user_id = auth.uid()
  on conflict do nothing;
  if found then perform private.log(p_pharmacy, 'MEDICINE_TERMS', 'compliance', '', 'Accepted the terms for medicine suggestions.'); end if;
end $$;

-- The licence also asks for the date of the list to be shown wherever it is used.
drop policy "Admins see which list is used" on public.medicine_list_versions;
revoke select on public.medicine_list_versions from authenticated;
grant select (id, source_day, entries, ready_at) on public.medicine_list_versions to authenticated;
create policy "Pharmacies and admins see which list is used" on public.medicine_list_versions for select to authenticated
  using (ready_at is not null and ((select private.is_admin()) or exists (select 1 from private.my_pharmacies())));

-- As before, but for one pharmacy, and only once its owner has accepted the terms.
drop function public.suggest_medicines(text);
create function public.suggest_medicines(p_pharmacy uuid, p_text text)
returns table (name text, generic_name text, manufacturer text, dosage_form text, strength text)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_words text[] := regexp_split_to_array(btrim(left(coalesce(p_text, ''), 100)), '\s+');
  v_first text := substring(lower(btrim(coalesce(p_text, ''))) from '^[a-z0-9]+');
  v_version integer;
  v_key text;
begin
  perform private.require(p_pharmacy, false, false);
  if not exists (select 1 from public.medicine_list_agreements a where a.pharmacy_id = p_pharmacy and a.terms_version = private.medicine_terms_version()) then
    raise exception 'The owner has to accept the terms for medicine suggestions first.' using errcode = '42501';
  end if;
  select max(v.id) into v_version from public.medicine_list_versions v where v.ready_at is not null;

  -- "Augmentin 625" is written there as 500 mg + 125 mg. When nothing matches, the last word is left off,
  -- but only for medicines with the same first word, and only when 4 letters remain: "Liv 52" must not offer Liv-Cet.
  for n in reverse cardinality(v_words)..1 loop
    v_key := private.search_key(array_to_string(v_words[1:n], ' '));
    exit when length(v_key) < case when n = cardinality(v_words) then 3 else 4 end;
    return query
      select l.name::text, l.generic_name::text, l.manufacturer::text, l.dosage_form::text, l.strength::text
      from public.medicine_list l
      where l.version_id = v_version and l.search_key >= v_key and l.search_key < v_key || '~'
        and (n = cardinality(v_words) or substring(lower(l.name) from '^[a-z0-9]+') = v_first)
      order by private.search_key(l.name) = v_key desc, length(l.name), l.dosage_form in ('Tablet', 'Capsule') desc, l.search_key, l.manufacturer
      limit 10;
    exit when found;
  end loop;
end $$;

revoke all on function private.medicine_terms_version() from public, anon, authenticated;
revoke all on function public.accept_medicine_terms, public.suggest_medicines from public, anon;
grant execute on function public.accept_medicine_terms, public.suggest_medicines to authenticated;
