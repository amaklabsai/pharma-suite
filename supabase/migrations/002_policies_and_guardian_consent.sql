-- Adds the columns used by /policies, complaints and guardian consent. Safe to re-run.
alter table public.store_profile add column if not exists return_policy text;

alter table public.inquiries
  add column if not exists topic text not null default 'availability' check (topic in ('availability', 'complaint')),
  add column if not exists submitted_for text not null default 'self' check (submitted_for in ('self', 'guardian'));

alter table public.rx_orders
  add column if not exists submitted_for text not null default 'self' check (submitted_for in ('self', 'guardian'));
