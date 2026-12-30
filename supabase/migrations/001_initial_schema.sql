-- =============================================================================
-- pharmacy-app — Initial Supabase Schema & RLS Policies
-- Regulatory Alignment: UP FSDA (FSDA/OC/2026-27/3208), Drugs Rules 1945,
-- G.S.R. 220(E), CP (E-Commerce) Rules 2020 + 2026 Amdt, DPDP Act 2023/2025,
-- CERT-In 2022 Directions, PPR 2015 Reg. 6.2 (5-yr Rx retention)
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. store_profile (Statutory identity, Drug Licence, Hospital PTR/PTC, CIN)
-- -----------------------------------------------------------------------------
create table if not exists public.store_profile (
  id uuid primary key default gen_random_uuid(),
  store_name text not null,
  licence_title text not null check (licence_title in ('Pharmacy', 'Chemists and Druggists', 'Drugstore')),
  entity_type text not null check (entity_type in ('proprietorship', 'partnership', 'llp', 'pvt_ltd', 'ltd')),
  cin_number text,
  gstin text,
  fssai_number text,
  form_20_number text not null,
  form_21_number text not null,
  licence_holder_name text not null,
  licensing_authority text not null,
  premises_address text not null,
  revenue_district text not null,
  state_name text not null default 'Uttar Pradesh',
  pincode text not null,
  phone text not null,
  fax text,
  email text not null,
  registered_rx_email text not null,
  operating_hours text not null,
  hospital_ptr_ptc_mode boolean not null default false,
  stock_last_updated_at timestamptz not null default now(),
  site_url text not null default '',
  grievance_officer_name text not null,
  grievance_officer_designation text not null,
  grievance_officer_email text not null,
  grievance_officer_phone text not null,
  nch_partner_id text,
  dark_pattern_audit_completed_at timestamptz,
  dark_pattern_audit_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. pharmacist_profile (Registered Pharmacist — PPR 2015 Reg. 12.1)
-- -----------------------------------------------------------------------------
create table if not exists public.pharmacist_profile (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.store_profile(id) on delete cascade,
  full_name text not null,
  qualification text not null,
  council_name text not null default 'Uttar Pradesh State Pharmacy Council',
  registration_number text not null,
  registration_valid_upto date not null,
  duty_hours text not null,
  photo_url text,
  is_in_charge boolean not null default true,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. medicine_stock (Weekly Stock Directory + Hospital PTR/PTC + E-Comm 2026)
-- -----------------------------------------------------------------------------
create table if not exists public.medicine_stock (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.store_profile(id) on delete cascade,
  sku_code text not null unique,
  brand_name text not null,
  generic_name text not null,
  manufacturer text not null,
  dosage_form text not null,
  strength text not null,
  pack_size text not null,
  category text not null check (category in ('Prescription', 'OTC', 'Medical Device', 'Supplement', 'Ayush')),
  schedule_class text not null check (schedule_class in ('OTC', 'H', 'H1', 'X', 'NDPS', 'E1')),
  is_banned_fdc boolean not null default false,
  is_alcohol_gt_12_pct_gt_30ml boolean not null default false,
  is_pregabalin boolean not null default false,
  stock_status text not null check (stock_status in ('in_stock', 'low_stock', 'out_of_stock')),
  quantity_available integer not null default 0 check (quantity_available >= 0),
  mrp numeric(10, 2) not null check (mrp >= 0),
  prior_price_30d numeric(10, 2) not null check (prior_price_30d >= 0),
  selling_price numeric(10, 2) not null check (selling_price >= 0),
  ptr numeric(10, 2) not null default 0 check (ptr >= 0),
  ptc numeric(10, 2) not null default 0 check (ptc >= 0),
  dpco_ceiling_price numeric(10, 2),
  gst_rate numeric(4, 2) not null default 5.00,
  hsn_code text not null default '3004',
  net_quantity_lmpc text,
  unit_sale_price text,
  country_of_origin text not null default 'India',
  is_imported boolean not null default false,
  importer_details text,
  best_before_date date,
  return_shipping_cost numeric(8, 2) not null default 0,
  description text not null default '',
  warning_note text,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. inquiries (Growth+ Availability / Callback Inquiries + DPDP Consent)
-- -----------------------------------------------------------------------------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  patient_name text not null,
  phone text not null,
  email text,
  medicine_query text not null,
  preferred_contact text not null check (preferred_contact in ('phone', 'email')),
  notes text,
  consent_language text not null check (consent_language in ('en', 'hi')),
  consent_given boolean not null check (consent_given = true),
  consent_timestamp timestamptz not null default now(),
  consent_notice_version text not null default 'DPDP-2026-v1',
  status text not null default 'new' check (status in ('new', 'contacted', 'resolved', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. rx_orders (Pro Doorstep Delivery & Pharmacist Rule 65(10) Queue)
-- -----------------------------------------------------------------------------
create table if not exists public.rx_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  patient_name text not null,
  patient_address text not null,
  patient_phone text not null,
  patient_email text not null,
  delivery_district text not null,
  rx_type text not null check (rx_type in ('acute', 'chronic')),
  rx_issue_date date not null,
  prescriber_name text not null,
  prescriber_reg_no text not null,
  rx_file_path text,
  rx_file_name text,
  items jsonb not null default '[]'::jsonb,
  total_mrp numeric(10, 2) not null default 0,
  total_payable numeric(10, 2) not null default 0,
  return_shipping_cost numeric(8, 2) not null default 0,
  no_substitution_acknowledged boolean not null default true,
  consent_language text not null default 'en' check (consent_language in ('en', 'hi')),
  consent_given boolean not null check (consent_given = true),
  consent_timestamp timestamptz not null default now(),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  rule_65_10_checklist jsonb not null default '{}'::jsonb,
  verified_by_pharmacist text,
  verified_at timestamptz,
  rejection_reason text,
  retention_until date not null default (current_date + interval '5 years')::date,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. audit_logs (CERT-In 180-day / DPDP 1-year log hygiene)
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Storage Buckets
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('pharmacist-photos', 'pharmacist-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('rx-uploads', 'rx-uploads', false)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.store_profile enable row level security;
alter table public.pharmacist_profile enable row level security;
alter table public.medicine_stock enable row level security;
alter table public.inquiries enable row level security;
alter table public.rx_orders enable row level security;
alter table public.audit_logs enable row level security;

-- Statutory disclosure tables: public read, authenticated admin write
create policy "Public read store_profile"
  on public.store_profile for select using (true);
create policy "Admin manage store_profile"
  on public.store_profile for all to authenticated using (true) with check (true);

create policy "Public read pharmacist_profile"
  on public.pharmacist_profile for select using (true);
create policy "Admin manage pharmacist_profile"
  on public.pharmacist_profile for all to authenticated using (true) with check (true);

create policy "Public read medicine_stock"
  on public.medicine_stock for select using (true);
create policy "Admin manage medicine_stock"
  on public.medicine_stock for all to authenticated using (true) with check (true);

-- Inquiries: controlled public insert (requires explicit consent_given = true), admin read/update
create policy "Public submit inquiry with consent"
  on public.inquiries for insert to anon, authenticated
  with check (consent_given = true);
create policy "Admin view and manage inquiries"
  on public.inquiries for select to authenticated using (true);
create policy "Admin update inquiries"
  on public.inquiries for update to authenticated using (true) with check (true);

-- Rx orders: controlled public insert (requires explicit consent_given = true), admin read/update
create policy "Public submit rx_order with consent"
  on public.rx_orders for insert to anon, authenticated
  with check (consent_given = true);
create policy "Admin view and manage rx_orders"
  on public.rx_orders for select to authenticated using (true);
create policy "Admin update rx_orders"
  on public.rx_orders for update to authenticated using (true) with check (true);

-- Audit logs: authenticated read & insert (append-only hygiene)
create policy "Admin read audit_logs"
  on public.audit_logs for select to authenticated using (true);
create policy "Admin insert audit_logs"
  on public.audit_logs for insert to authenticated with check (true);

-- Storage Policies
create policy "Public read pharmacist photos"
  on storage.objects for select using (bucket_id = 'pharmacist-photos');
create policy "Admin upload pharmacist photos"
  on storage.objects for insert to authenticated with check (bucket_id = 'pharmacist-photos');
create policy "Admin update pharmacist photos"
  on storage.objects for update to authenticated using (bucket_id = 'pharmacist-photos');

create policy "Controlled rx upload"
  on storage.objects for insert to anon, authenticated with check (bucket_id = 'rx-uploads');
create policy "Admin read rx uploads"
  on storage.objects for select to authenticated using (bucket_id = 'rx-uploads');
