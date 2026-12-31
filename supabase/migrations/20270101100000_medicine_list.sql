-- A list of medicines sold in India that fills in the medicine form. Every pharmacy shares it, and only platform admins change it.
-- It comes from Common Drug Codes for India (C-DAC): https://www.nrces.in/services/national-releases
-- Its licence covers use within India, so only people who work at a pharmacy here can search it.

-- /admin/medicine-list is where the list is replaced.
alter table public.pharmacies drop constraint slug_reserved;
alter table public.pharmacies add constraint slug_reserved
  check (slug not in ('www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new', 'dawaready', 'medicine-list'));

create table public.medicine_list_versions (
  id integer generated always as identity primary key,
  -- The day the source was last changed, as the source itself says.
  source_day date not null,
  entries integer not null default 0,
  loaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Null while it is still being sent. The newest ready one is searched.
  ready_at timestamptz
);
create index medicine_list_versions_loaded_by on public.medicine_list_versions (loaded_by);

-- Kept in the "C" order so that one range of the index holds everything that starts with what was typed.
create table public.medicine_list (
  version_id integer not null references public.medicine_list_versions (id) on delete cascade,
  name varchar(150) not null check (btrim(name) <> ''),
  generic_name varchar(300) not null check (btrim(generic_name) <> ''),
  manufacturer varchar(200) not null,
  dosage_form varchar(100) not null,
  strength varchar(100) not null,
  -- "Taxim-O" 200 mg is found by taxim o, taximo and taxim-o 200. A point counts only inside a number.
  search_key text collate "C" not null
    generated always as (regexp_replace(lower(name::text || strength::text), '(?<![0-9])\.|\.(?![0-9])|[^a-z0-9.]', '', 'g')) stored
);
create index medicine_list_search on public.medicine_list (version_id, search_key);

alter table public.medicine_list_versions enable row level security;
alter table public.medicine_list enable row level security;
revoke all on public.medicine_list_versions, public.medicine_list from anon, authenticated;
grant select on public.medicine_list_versions to authenticated;
create policy "Admins see which list is used" on public.medicine_list_versions for select to authenticated
  using ((select private.is_admin()));
-- Nobody reads the list itself directly: only through suggest_medicines.

create function private.search_key(p_text text) returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(lower(p_text), '(?<![0-9])\.|\.(?![0-9])|[^a-z0-9.]', '', 'g') $$;

-- Up to 10 medicines whose name, then strength, starts with what was typed.
create function public.suggest_medicines(p_text text)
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
  if not exists (select 1 from private.my_pharmacies()) then
    raise exception 'Only people who work at a pharmacy can search the medicine list.' using errcode = '42501';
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

-- A new list is sent in parts and takes over only when all of it has arrived.
create function public.admin_start_medicine_list(p_source_day date) returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_id integer;
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  -- What an interrupted upload left behind.
  delete from public.medicine_list_versions where ready_at is null and (loaded_by = auth.uid() or created_at < now() - interval '1 day');
  insert into public.medicine_list_versions (source_day, loaded_by) values (p_source_day, auth.uid()) returning id into v_id;
  return v_id;
end $$;

-- p_rows: [[name, generic name, company, form, strength], ...]
create function public.admin_add_to_medicine_list(p_version integer, p_rows jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.medicine_list_versions where id = p_version and loaded_by = auth.uid() and ready_at is null) then
    raise exception 'This upload was stopped or replaced. Start it again.' using errcode = 'check_violation';
  end if;
  insert into public.medicine_list (version_id, name, generic_name, manufacturer, dosage_form, strength)
  select p_version, r ->> 0, r ->> 1, r ->> 2, r ->> 3, r ->> 4 from jsonb_array_elements(p_rows) r;
end $$;

create function public.admin_finish_medicine_list(p_version integer, p_entries integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only a platform admin can do this.' using errcode = '42501';
  end if;
  if p_entries < 1 or p_entries <> (select count(*) from public.medicine_list where version_id = p_version) then
    raise exception 'Some of the list did not arrive. Start the upload again.' using errcode = 'check_violation';
  end if;
  update public.medicine_list_versions set ready_at = now(), entries = p_entries
  where id = p_version and loaded_by = auth.uid() and ready_at is null;
  if not found then
    raise exception 'This upload was stopped or replaced. Start it again.' using errcode = 'check_violation';
  end if;
  delete from public.medicine_list_versions where ready_at is not null and id < p_version;
end $$;

revoke all on function private.search_key(text) from public, anon, authenticated;
revoke all on function public.suggest_medicines, public.admin_start_medicine_list, public.admin_add_to_medicine_list, public.admin_finish_medicine_list from public, anon;
grant execute on function public.suggest_medicines, public.admin_start_medicine_list, public.admin_add_to_medicine_list, public.admin_finish_medicine_list to authenticated;
