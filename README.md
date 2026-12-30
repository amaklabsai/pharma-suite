# Kashi Medicos — Retail & Hospital Pharmacy Compliance Web App

> This is the redesigned app. The previous version is untouched in `../pharmacy-app`.

White-label Next.js (App Router) + TypeScript + Tailwind CSS v4 + Supabase application built for Indian Retail & Hospital Pharmacies, seeded with demo data for **Kashi Medicos, Varanasi, Uttar Pradesh**.

> **Disclaimer:** Regulatory workflows align with research as of **28 December 2026** (UP FSDA directive `FSDA/OC/2026-27/3208`, Drugs & Cosmetics Act 1940 / Rules 1945, G.S.R. 220(E), DMR Act 1954, PPR 2015, CP E-Commerce Rules 2020 + 2026 Amendment `G.S.R. 789(E)`, DPDP Act 2023 / Rules 2025, CERT-In 2022, and RPwD / IS 17802). This software does not constitute formal legal advice.

> **Compliance Checklist:** See [`COMPLIANCE.md`](./COMPLIANCE.md) for the complete requirement-by-requirement checklist of what is needed to comply on Starter, Growth, and Pro tiers.

## Features & Commercial Package Tiers

Controlled via `NEXT_PUBLIC_PACKAGE_TIER` (`starter` | `growth` | `pro`) and switchable live in Demo Mode from the site footer or the dashboard sidebar:

| Tier | Routes & Capabilities |
| :--- | :--- |
| **Starter** *(Disclosure Core)* | `/` landing page with stock search, `/medicines` the full stock list, and the public disclosures (Form 20/21 bar, exact signboard title, non-promotional registered pharmacist ID per PPR 12.1, searchable weekly medicine stock directory with freshness indicator; PTR/PTC prices are off unless the store turns on hospital mode, conditional Companies Act Rule 26(1) CIN footer, PvPI ADR `1800-180-3024` & MANAS `1933` references), `/policies` privacy, returns and complaints, `/print/qr-standee` bilingual Hindi+English print-ready QR standee, `/dashboard` management. Zero third-party trackers or data forms. |
| **Growth** *(+ DPDP Inquiries)* | Everything in Starter, plus `/inquiry` availability/callback inquiry form with standalone bilingual (English/Hindi) DPDP/SPDI consent notice, self-serve consent withdrawal, Grievance Officer contact, and Admin Inquiry Inbox. |
| **Pro** *(+ Transactional Guardrails)* | Everything in Growth, plus `/order` doorstep delivery & Rx-upload workflow enforcing G.S.R. 220(E) (same revenue district, Rx age <=7d acute / <=30d chronic, hard blocks on Sch. H1 incl. Pregabalin eff. 16 Nov 2026 & >12% alcohol >30 ml liquids eff. ~9 Jan 2027, Sch. X, NDPS, banned s. 26A FDCs), CP (E-Commerce) Rules 2026 (30-day prior price, best-before date, return shipping cost, NCH & Dark Patterns annual self-audit), LMPC net quantities, Pharmacist Rule 65(10) Verification Queue with 5-year retention tag, `/print/memo?order=ID` cash memo. |

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev -- -p 3105
```

Open http://localhost:3105. In development, the pill at the bottom of the page (or `?data=worst`, `empty`, `one`, `huge`) swaps in test data.

When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are omitted, the app runs seamlessly in **Local Demo Mode** with pre-seeded **Kashi Medicos** data (19 medicines, sample inquiries, Rx orders, audit logs) persisted in `localStorage`.

## Not finished yet

- **Supabase does not store changes.** Orders, inquiries, uploads and dashboard edits are saved only in the visitor's own browser, even with Supabase keys set, and stock rows read from Supabase are not shown. Do not go live before this is built.
- The cash memo is emailed by opening the staff member's mail app, or printed. Nothing is sent automatically.
- Consent notices are in English and Hindi. Other languages are offered by phone.
- There is no delivery charge setting. Delivery shows as ₹0.

## Connecting Supabase

1. Copy `.env.example` to `.env.local` and supply your project credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_PACKAGE_TIER=pro
   NEXT_PUBLIC_SITE_URL=https://yourpharmacy.in
   ```
2. Run both SQL migrations, in order, in the Supabase SQL editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_policies_and_guardian_consent.sql` (return policy, complaint topic, who the inquiry is for)
   - Creates tables: `store_profile`, `pharmacist_profile`, `medicine_stock`, `inquiries`, `rx_orders`, `audit_logs`
   - Creates Storage buckets: `pharmacist-photos` (public read), `rx-uploads` (private, controlled insert + authenticated admin read)
   - Enables Row Level Security (RLS) policies on all tables.
3. Create an admin user in **Supabase Auth -> Users** to log into `/dashboard`.

## Verification Commands

```bash
npx tsc --noEmit
npm run build
```
"# Pharmacy-app" 
