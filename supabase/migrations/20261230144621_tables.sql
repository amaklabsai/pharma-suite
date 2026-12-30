-- Tables for many pharmacies. Every row belongs to one pharmacy through pharmacy_id.
--
-- Same convention as the app: empty text means "not given yet"; null for dates and numbers.
-- Nothing is filled in for the owner.
--
-- This file ends by closing every table to the API. 20261230144812_access_rules.sql opens only
-- what each person needs, so running this file alone exposes nothing.

-- Helpers live here. The API does not serve this schema.
create schema if not exists private;
revoke all on schema private from public;

create table public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  -- The permanent web address. Printed QR signs point at it, so nobody can change it through the API.
  slug varchar(50) not null unique,
  -- Null while the page is a draft.
  published_at timestamptz,
  -- Set by a platform admin to take a page down. The owner can't undo it.
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) >= 3),
  constraint slug_reserved check (slug not in ('www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos'))
);

-- Kept apart from the store's own details so that only a platform admin can change it.
create table public.plans (
  pharmacy_id uuid primary key references public.pharmacies (id) on delete cascade,
  tier text not null default 'starter' check (tier in ('starter', 'growth', 'pro')),
  -- Last paid day. Editing stops after it; the public page stays up 30 days longer.
  paid_until date not null,
  updated_at timestamptz not null default now()
);

-- People who run the product, not a pharmacy. Rows are added by hand in the SQL editor only.
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.members (
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  display_name varchar(120) not null check (length(btrim(display_name)) >= 2),
  -- Only a member marked here can approve a delivery order.
  is_pharmacist boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (pharmacy_id, user_id)
);
create index members_user on public.members (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  email varchar(160) not null check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null check (role in ('owner', 'staff')),
  invited_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz
);
create unique index invitations_open on public.invitations (pharmacy_id, email) where accepted_at is null;
create index invitations_email on public.invitations (email) where accepted_at is null;

create table public.store_profiles (
  pharmacy_id uuid primary key references public.pharmacies (id) on delete cascade,
  store_name varchar(200) not null check (btrim(store_name) <> ''),
  licence_title text not null default '' check (licence_title in ('', 'Pharmacy', 'Chemists and Druggists', 'Drugstore')),
  entity_type text not null default '' check (entity_type in ('', 'proprietorship', 'partnership', 'llp', 'pvt_ltd', 'ltd')),
  cin_number varchar(30) not null default '',
  gstin varchar(20) not null default '',
  fssai_number varchar(20) not null default '',
  form_20_number varchar(100) not null default '',
  form_21_number varchar(100) not null default '',
  licence_holder_name varchar(200) not null default '',
  licensing_authority varchar(200) not null default '',
  premises_address varchar(400) not null default '',
  revenue_district varchar(100) not null default '',
  state_name varchar(100) not null default 'Uttar Pradesh',
  pincode varchar(10) not null default '',
  phone varchar(60) not null default '',
  fax varchar(60) not null default '',
  email varchar(160) not null default '',
  registered_rx_email varchar(160) not null default '',
  operating_hours varchar(300) not null default '',
  hospital_ptr_ptc_mode boolean not null default false,
  -- Set only by confirm_stock(), so the public date always has a named person behind it.
  stock_last_updated_at timestamptz,
  stock_confirmed_by varchar(120) not null default '',
  site_url varchar(300) not null default '',
  grievance_officer_name varchar(200) not null default '',
  grievance_officer_designation varchar(200) not null default '',
  grievance_officer_email varchar(160) not null default '',
  grievance_officer_phone varchar(60) not null default '',
  nch_partner_id varchar(100) not null default '',
  dark_pattern_audit_state jsonb not null default '{}'
    check (jsonb_typeof(dark_pattern_audit_state) = 'object' and pg_column_size(dark_pattern_audit_state) < 4000),
  -- Set only by sign_yearly_audit(), so it can't be backdated.
  dark_pattern_audit_completed_at timestamptz,
  return_policy varchar(2000) not null default '',
  updated_at timestamptz not null default now(),
  constraint stock_date_has_a_name check ((stock_last_updated_at is null) = (stock_confirmed_by = ''))
);

create table public.pharmacists (
  pharmacy_id uuid primary key references public.pharmacies (id) on delete cascade,
  full_name varchar(200) not null default '',
  qualification varchar(200) not null default '',
  council_name varchar(200) not null default 'Uttar Pradesh State Pharmacy Council',
  registration_number varchar(100) not null default '',
  registration_valid_upto date,
  duty_hours varchar(300) not null default '',
  -- Path inside the pharmacist-photos bucket.
  photo_path varchar(300) not null default '',
  is_in_charge boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  sku_code varchar(100) not null check (btrim(sku_code) <> ''),
  -- "A1" and "a1 " are the same medicine when a stock file is imported.
  sku_key text generated always as (lower(btrim(sku_code::text))) stored,
  brand_name varchar(200) not null check (btrim(brand_name) <> ''),
  generic_name varchar(300) not null check (btrim(generic_name) <> ''),
  manufacturer varchar(200) not null default '',
  dosage_form varchar(100) not null default '',
  strength varchar(100) not null default '',
  pack_size varchar(200) not null default '',
  category text not null check (category in ('Prescription', 'OTC', 'Medical Device', 'Supplement', 'Ayush')),
  schedule_class text not null check (schedule_class in ('OTC', 'H', 'H1', 'X', 'NDPS', 'E1')),
  is_banned_fdc boolean not null default false,
  is_alcohol_gt_12_pct_gt_30ml boolean not null default false,
  is_pregabalin boolean not null default false,
  stock_status text not null check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  quantity_available integer check (quantity_available >= 0),
  mrp numeric(10, 2) not null check (mrp > 0),
  prior_price_30d numeric(10, 2) check (prior_price_30d > 0),
  selling_price numeric(10, 2) check (selling_price > 0),
  ptr numeric(10, 2) check (ptr > 0),
  ptc numeric(10, 2) check (ptc > 0),
  dpco_ceiling_price numeric(10, 2) check (dpco_ceiling_price > 0),
  gst_rate numeric(4, 2) check (gst_rate in (0, 5)),
  hsn_code varchar(8) not null default '',
  net_quantity_lmpc varchar(200) not null default '',
  unit_sale_price varchar(200) not null default '',
  country_of_origin varchar(100) not null default '',
  is_imported boolean generated always as (btrim(country_of_origin::text) <> '' and lower(btrim(country_of_origin::text)) <> 'india') stored,
  importer_details varchar(400) not null default '',
  best_before_date date,
  return_shipping_cost numeric(8, 2) check (return_shipping_cost >= 0),
  description varchar(1000) not null default '',
  warning_note varchar(1000) not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medicines_one_per_code unique (pharmacy_id, sku_key),
  constraint price_within_mrp check (selling_price <= mrp),
  constraint price_within_ceiling check (selling_price <= dpco_ceiling_price),
  -- A price below MRP is shown with the lowest price of the last 30 days.
  constraint discount_needs_30_day_low check (selling_price is null or selling_price >= mrp or prior_price_30d is not null),
  -- Pregabalin is Schedule H1 by law, whatever a stock file says.
  constraint pregabalin_is_marked check (is_pregabalin or (brand_name || ' ' || generic_name) !~* 'pregabalin'),
  constraint pregabalin_is_h1 check (not is_pregabalin or schedule_class = 'H1')
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  reference_code text not null unique,
  topic text not null check (topic in ('availability', 'complaint')),
  submitted_for text not null check (submitted_for in ('self', 'guardian')),
  patient_name varchar(120) not null check (length(btrim(patient_name)) >= 2),
  phone varchar(16) not null check (length(regexp_replace(phone, '\D', '', 'g')) between 10 and 15),
  email varchar(160) not null default '',
  medicine_query varchar(1000) not null check (btrim(medicine_query) <> ''),
  preferred_contact text not null check (preferred_contact in ('phone', 'email')),
  notes varchar(500) not null default '',
  consent_language text not null check (consent_language in ('en', 'hi')),
  consent_given boolean not null check (consent_given),
  consent_timestamp timestamptz not null default now(),
  consent_notice_version text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'resolved', 'withdrawn')),
  created_at timestamptz not null default now(),
  constraint email_reply_needs_email check (preferred_contact <> 'email' or email like '%_@_%')
);
create index inquiries_by_pharmacy on public.inquiries (pharmacy_id, created_at desc);

create table public.rx_orders (
  id uuid primary key default gen_random_uuid(),
  -- Prescriptions must be kept five years, so a pharmacy with orders can't be deleted.
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  order_code text not null unique,
  submitted_for text not null check (submitted_for in ('self', 'guardian')),
  patient_name varchar(120) not null check (length(btrim(patient_name)) >= 2),
  patient_address varchar(400) not null check (length(btrim(patient_address)) >= 10),
  patient_phone varchar(16) not null check (length(regexp_replace(patient_phone, '\D', '', 'g')) between 10 and 15),
  patient_email varchar(160) not null check (patient_email like '%_@_%'),
  delivery_district varchar(100) not null,
  needs_prescription boolean not null,
  rx_type text check (rx_type in ('acute', 'chronic')),
  rx_issue_date date,
  prescriber_name varchar(120) not null default '',
  prescriber_reg_no varchar(60) not null default '',
  rx_file_name varchar(200) not null default '',
  -- Where the customer may upload the prescription, inside the prescriptions bucket.
  rx_upload_path text unique,
  -- What was ordered, at the price that day. Built by submit_order() from the stock list.
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  total_mrp numeric(12, 2) not null,
  total_payable numeric(12, 2) not null,
  return_shipping_cost numeric(8, 2) not null,
  no_substitution_acknowledged boolean not null,
  consent_language text not null check (consent_language in ('en', 'hi')),
  consent_given boolean not null check (consent_given),
  consent_timestamp timestamptz not null default now(),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  rule_65_checklist jsonb not null default '{}',
  -- The name stays readable after the person's login is gone.
  verified_by text,
  verified_by_user uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  rejection_reason varchar(500),
  retention_until date not null,
  created_at timestamptz not null default now(),
  constraint prescription_details check (
    not needs_prescription
    or (rx_type is not null and rx_issue_date is not null and length(btrim(prescriber_name)) >= 3
        and length(btrim(prescriber_reg_no)) >= 3 and rx_upload_path is not null and no_substitution_acknowledged)
  ),
  constraint decision_has_a_name check ((verification_status = 'pending') = (verified_by is null and verified_at is null))
);
create index rx_orders_by_pharmacy on public.rx_orders (pharmacy_id, created_at desc);

-- Who did what, when, and to how many items. Written by the database only; nobody can edit it.
create table public.activity_log (
  id bigint generated always as identity primary key,
  pharmacy_id uuid not null references public.pharmacies (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text not null,
  action text not null,
  entity_type text not null check (entity_type in ('store', 'pharmacist', 'stock', 'inquiry', 'rx_order', 'compliance', 'tier', 'people')),
  entity_id text not null default '',
  summary text not null,
  item_count integer,
  created_at timestamptz not null default now()
);
create index activity_log_by_pharmacy on public.activity_log (pharmacy_id, created_at desc);

-- Closed until the access rules open them. Supabase may give the API roles every right on a new table.
do $$
declare t text;
begin
  foreach t in array array['pharmacies', 'plans', 'platform_admins', 'members', 'invitations', 'store_profiles',
                           'pharmacists', 'medicines', 'inquiries', 'rx_orders', 'activity_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;
revoke all on sequence public.activity_log_id_seq from public, anon, authenticated;
