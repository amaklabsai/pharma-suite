# DawaReady — Syndicated / Companion Articles (Medium/Substack & Dev.to/Hashnode)

> **CRITICAL SEO RULE — Set Canonical URLs Before Publishing!**  
> Never cross-post duplicate content without a canonical tag pointing back to `https://dawaready.com/blog/...`. Otherwise Medium, Dev.to, or Hashnode (which have higher Domain Ratings) can outrank your own site and cannibalize organic traffic.

---

## Canonical Setup Quick Guide

| Platform | Where to Set Canonical URL | Target URL |
| :--- | :--- | :--- |
| **Medium** | Editor → `•••` menu → **More settings** → **Advanced Settings** → *This story was originally published elsewhere* → paste URL *(or use Stories → Import a story)* | Article 1 → `https://dawaready.com/blog/up-fsda-pharmacy-website-requirements-2026` |
| **Substack** | Send note at top: *"Companion summary originally published at [DawaReady Guides](https://dawaready.com/blog/up-fsda-pharmacy-website-requirements-2026)"* (Substack doesn't expose custom `<link rel="canonical">` for arbitrary external URLs — so always rewrite as a distinct **companion essay** and link clearly to the canonical guide!) | Article 1 (rewrite slightly if posting on Substack) |
| **Dev.to** | YAML frontmatter: `canonical_url: https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide` *(or Editor → Gear icon → Canonical URL)* | Article 2 → `https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide` |
| **Hashnode** | Post Settings → **Are you republishing?** → Toggle ON → paste **Original Article URL** | Article 2 → `https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide` |

**Publish Timing:** Publish the original blog post on `dawaready.com/blog/...` **first**, wait until Google Search Console shows it indexed (usually 24–72 hours), *then* syndicate/publish these companion articles with canonical tags enabled.

---

# Article 1 — Medium / Substack (Indian Healthcare Founders & Pharmacy Owners)

**Canonical URL:** `https://dawaready.com/blog/up-fsda-pharmacy-website-requirements-2026`  
**Suggested Medium Tags:** `India`, `Healthcare`, `Pharmacy`, `Small Business`, `Compliance`  
**Target Readers:** UP retail & hospital pharmacy owners, Indian healthcare founders, pharmacy ops consultants

**Title:**
> Putting a Neighborhood Medical Store Online in Uttar Pradesh: A Plain-English Disclosure Checklist (Without the Scare Tactics)

**Subtitle:**
> What UP pharmacies should actually verify with their District Drug Inspector, why a free disclosure page shouldn't carry ad trackers, and how to avoid paying ₹30,000 for non-compliant agency websites.

**Body:**

Walk into almost any busy medical store in Lucknow, Varanasi, Kanpur, or Noida right now and you'll hear the same story: a WhatsApp forward claiming every chemist must suddenly buy an expensive "e-pharmacy website" immediately, followed within hours by a cold call quoting ₹25,000 to ₹40,000.

When we started building **DawaReady** (`https://dawaready.com`) — a private software service for pharmacies in Uttar Pradesh, not affiliated with UP FSDA or any government body — the first rule we set for ourselves was simple: **separate verified facts from rumours.**

### First, What Is Actually Confirmed vs. Unconfirmed?

There is no central Indian statute forcing an ordinary brick-and-mortar retail pharmacy to own a website. Central drug, advertising, privacy, tax, and e-commerce laws trigger *when* you publish a website, collect personal data, or sell medicines online.

Uttar Pradesh is currently the one state widely reported to have issued a state-level disclosure directive — cited in news coverage as **`FSDA/OC/2026-27/3208`** (and `FSDA/26-27/838`), reported effective **1 November 2026**, with hospital/in-patient pharmacy drives reported through late December 2026.

Here is the honest caveat most vendors conveniently skip: **the signed circular PDF is not publicly posted on `fsdaup.gov.in`.** Requirements circulate through corroborated news reporting and local guidance. Before spending money on any vendor, every store owner should confirm what applies to their exact premises with their **District Drug Inspector**.

### The Practical Disclosure-Only Checklist

If your store publishes a disclosure-only public page (no shopping cart, no contact forms, no payment gateway), these are the core details that match both corroborated UP reporting and existing central Drugs Rules:

1. **Accurate Store Identity & Signboard Title (`Drugs Rules 65(15)`, `D&C Act s. 18`)**  
   Your page title must match your physical signboard and licence category — *"Pharmacy"* (compounding/Schedule N), *"Chemists and Druggists"*, or *"Drugstore"*. Never market retail sales to patients using wholesale Form `20B` / `21B` / `20G` licences.

2. **Retail Drug Licence Numbers & Premises**  
   Show valid **Form 20** (general) and **Form 21** (Schedule C/C1) numbers (`Form 20F` if Schedule X applies), along with the legal licence holder's name and full licensed premises address matching your physical licence under `Rule 62`.

3. **Appointed Registered Pharmacist (`PPR 2015 Reg. 3.3 & 12.1`)**  
   Display the pharmacist's full name, UP State Pharmacy Council registration number, and a **plain, non-promotional identification photo**. No cure claims, no endorsements, and no promotional taglines.

4. **Weekly-Updated Medicine Stock List**  
   Provide a searchable list of medicines showing a prominent **last-updated date/timestamp**, refreshed at least every 7 days — typically exported as a CSV from your billing software.

5. **Billing-Counter QR Code**  
   Place a clear, scannable QR code (ideally in both Hindi and English) at the billing counter so customers can open your page on their phone without installing an app.

6. **Hospital / In-Patient Pharmacy Extra Columns (Confirm Locally)**  
   Most reporting notes that extra columns — **Manufacturer, Brand Name, Generic Name, PTR (Price to Retailer), and PTC (Price to Consumer)** — apply to hospital and in-patient pharmacies. Keep them toggleable and confirm with your District Drug Inspector.

7. **Helpful National Helplines**  
   Display **PvPI Adverse Drug Reaction toll-free `1800-180-3024`** and **MANAS Narcotics Helpline `1933`** as trusted patient references.

### Why "Free Disclosure + Zero Trackers" Beats a Bloated Agency Site

Most generic web agencies treat a pharmacy like a clothing shop: they install Google Analytics, Meta Pixels, popup lead forms, "Up to 60% Off" banners, and copy-pasted blog posts claiming medicines "permanently cure diabetes."

In Indian healthcare, that creates three avoidable headaches overnight:

- **DMR Act 1954 risk:** Cure claims for scheduled diseases, "100% safe" promises, and vague exaggerated discounts are prohibited across web pages, FAQs, and metadata.
- **Privacy compliance triggers:** Under the SPDI Rules (and **DPDP Act 2023 / Rules 2025 Phase 3, effective 13 May 2027**), collecting phone numbers, running ad pixels, or embedding inquiry forms triggers standalone multilingual consent notices, grievance officers, log retention, and breach-notification clocks.
- **Weekly freshness breaks:** A static brochure website built once for ₹30,000 quickly goes stale the moment a store can't update its stock list every week.

That's why when we designed DawaReady, we made the **Starter disclosure tier completely free (₹0)** with **zero third-party trackers**, row-by-row CSV checking, and a printable Hindi + English counter QR standee. Stores only step up to paid plans (**Growth** at ₹999/month or ₹9,999/year for customer inquiries with Hindi/English DPDP consent, and **Pro** at ₹2,499/month or ₹24,999/year for same-district prescription-verified delivery orders) when they actually *need* interactive flows — never for basic disclosures.

### What Healthcare Founders Should Take Away

If you're building software for Tier-1, Tier-2, or Tier-3 Indian SMBs:

- **Lead with honesty about ambiguity.** Telling a medical store owner "confirm this with your District Drug Inspector — no software can guarantee licence safety" builds far more trust than fear-based sales scripts.
- **Respect the counter, not just the cloud.** A bilingual QR standee sitting beside the billing printer is your strongest distribution and verification asset.
- **Default to minimum data collection.** Fewer trackers mean lower legal liability for both you and the small business owner.

For the full structured guide, comparison table, and frequently asked questions, read our complete original post:  
**[UP FSDA Pharmacy Website Requirements (2026–27 Guide)](https://dawaready.com/blog/up-fsda-pharmacy-website-requirements-2026)**

*(Disclosure: I'm part of the team building DawaReady by Amaklabs — a private SaaS platform for pharmacies in Uttar Pradesh, not affiliated with or approved by UP FSDA or any government body. This article is educational product guidance, not formal legal advice.)*

---

# Article 2 — Dev.to / Hashnode (Software Engineers & Indie SaaS Builders)

**Dev.to Frontmatter (copy-paste as-is):**
```yaml
---
title: "Building a Multi-Tenant Compliance SaaS for UP Pharmacies with Next.js 15, Supabase & a Forgiving CSV Parser"
published: true
description: "Practical engineering notes from building DawaReady: handling messy Indian billing-software CSV exports (UTF-16LE/Windows-1252), PostgreSQL RLS tenant isolation in Mumbai, and automated DMR Act wording checks."
tags: nextjs, supabase, typescript, saas
canonical_url: https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide
---
```

*(On Hashnode, paste `https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide` into Post Settings → Original Article URL.)*

**Body:**

When you build B2B SaaS for neighborhood medical stores in Uttar Pradesh, your hardest engineering problems aren't Kubernetes scaling or edge AI — they're **Windows-1252 CSV exports**, **`4" bandage` unescaped quotes**, **strict per-tenant privacy isolation**, and **preventing accidental healthcare-advertising violations**.

Full disclosure: I'm on the team building **[DawaReady](https://dawaready.com)** (by Amaklabs), a private multi-tenant SaaS giving UP retail and hospital pharmacies a free Starter disclosure page (Form 20/21 licence, registered pharmacist, weekly-updated stock list, printable bilingual Hindi+English counter QR standee) plus paid Growth and Pro tiers. *(Note: DawaReady is a private service, not affiliated with UP FSDA or any government body; the signed UP FSDA circular PDF cited in news coverage is not publicly posted on `fsdaup.gov.in`, so we always advise stores to confirm locally with their District Drug Inspector.)*

Here are four practical technical patterns from our stack — **Next.js 15.3 + React 19 + TypeScript 5.8 + Tailwind CSS v4 + Supabase (`ap-south-1` Mumbai)** — that transferred directly into real-world reliability.

---

### 1. Decoding Indian Billing-Software CSVs Without Crashing

We assumed pharmacies would upload clean UTF-8 comma-separated CSVs. In reality, exports from Excel, Marg ERP, Vyapar, and older Windows billing tools arrive as:
- **UTF-16LE** (when someone clicks Excel's *"Unicode Text"*)
- **Windows-1252** (legacy desktop apps exporting `₹` or accented characters)
- **Tab- or semicolon-delimited** files with stray quoted newlines and literal inch marks like `4" bandage`

Instead of forcing non-technical chemists to troubleshoot character encodings, we wrote a small zero-dependency decoder in `src/lib/stock-file.ts`:

```ts
/** Excel's "Unicode text" is UTF-16, and older Windows programs don't write UTF-8. */
export function decodeFile(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
```

From there, we parse the entire file at once (preserving newlines inside quoted fields), detect the delimiter, map arbitrary billing-software headings into a canonical 21-column schema (`brand_name`, `generic_name`, `manufacturer`, `pack_size`, `category`, `schedule_class`, `stock_status`, `mrp`, `selling_price`, `ptr`, `dpco_ceiling_price`, `gst_rate`, `net_quantity_lmpc`, etc.), and show store staff a **row-by-row validation preview** *before* a single row is written to Postgres.

For the user-facing step-by-step CSV guide we share with pharmacy teams, see the canonical post: [Weekly Medicine Stock List CSV Guide](https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide).

---

### 2. Automated Healthcare Wording Checks at Entry Time

Under India's **Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954** (`ss. 3–5`), **Drugs Rules Schedule J**, and consumer-protection advisories against vague discounts (`CPA 2019`), a public pharmacy page must not carry:
- Cure claims or scheduled-disease marketing wording (diabetes, cancer, blood pressure, asthma, etc.)
- `"100% safe"` / `"no side effects"` / `"miracle drug"` claims
- Vague exaggerated banners (`"Up to 70% off"`, `"mega sale"`, `"bumper offer"`)
- Known banned fixed-dose combinations (`s. 26A` FDCs)

We ship a pure TypeScript guard (`src/lib/compliance.ts`) that inspects user-entered descriptions — with smart false-positive stripping! For example, `"blood pressure"` is flagged as a scheduled disease reference *unless* it's naming a physical medical device:

```ts
// "Blood pressure monitor" names a product; it does not claim to treat anything.
const DEVICE_NAMES = /\bblood pressure\s+(monitor|machine|meter|cuff)s?\b/gi;

export function validateComplianceText(input: string): ComplianceIssue[] {
  const text = input.replace(DEVICE_NAMES, '');
  const issues: ComplianceIssue[] = [];
  if (!text.trim()) return issues;
  // ...checks DMR_PATTERNS, VAGUE_DISCOUNT_PATTERNS, BANNED_FDC_PATTERNS, BANNED_SALTS
  return issues;
}
```

Checking **both** exact FDC phrase patterns and unordered salt arrays (`['nimesulide', 'paracetamol', 'caffeine']`) catches banned combinations even when a billing export lists salts in a different order or inserts strengths (`500mg`) between them.

---

### 3. Multi-Tenant Isolation & Testing RLS Locally with PGlite

Because DawaReady serves many independent licensed pharmacies from one codebase — and each store acts as its own entity (`Rule 62`, *not* a shared marketplace) — tenant isolation lives directly in **PostgreSQL Row Level Security (RLS)** on Supabase **Mumbai (`ap-south-1`)**.

Two choices paid off immediately:
1. **Local RLS integration tests using `@electric-sql/pglite`:** Running `npm run test:db` (`node --test supabase/tests/access.test.mjs`) executes our actual SQL migrations and access-rule assertions locally in seconds — no shared staging DB needed to catch a missing policy before deploy.
2. **Strict data-tier separation:**
   - **Starter (Disclosure-Only, ₹0):** No analytics pixels, no lead forms, no cookies for public visitors — keeping pure disclosure pages lightweight and tracker-free.
   - **Growth (`₹999/mo` / `₹9,999/yr`):** Adds DPDP/SPDI-ready Hindi + English inquiry forms, consent withdrawal, and 1-year inquiry retention.
   - **Pro (`₹2,499/mo` / `₹24,999/yr`):** Adds same-district Rx orders gated by a registered pharmacist check, hard online blocks for Schedule H1/X/NDPS, GST cash memos, and 5-year prescription retention (`PPR 6.2`).

---

### 4. Keeping Print-Ready QR Standees Reliable Forever

Every live pharmacy URL follows a permanent path contract (`src/lib/business.ts`):

```ts
/** Printed on counter signs, so the path structure must never change. */
export const publicUrl = (slug: string) => `${BUSINESS.url}/site/${slug}`;
```

Because we generate print-ready bilingual Hindi + English counter standees using `qrcode` directly from that canonical slug URL, treating the URL structure as an immutable contract prevents laminated signs sitting on physical billing counters from ever turning into 404s — while tenant demo/private pages stay `noindex` in search engines so thin/unreviewed pages never pollute `dawaready.com`'s crawl budget.

---

### Wrapping Up

Building software for regulated Indian SMBs isn't about layering AI buzzwords on top of a form. It's about respecting messy real-world inputs, baking guardrails directly into the data layer, keeping free disclosure surfaces tracker-free, and being relentlessly honest about what software can (and cannot) guarantee.

If you're working on multi-tenant Supabase RLS, Indian healthcare compliance checks, or ugly CSV parsers from legacy ERPs, I'd love to swap notes in the comments!

*Original CSV workflow guide (canonical): [https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide](https://dawaready.com/blog/weekly-medicine-stock-list-csv-guide)*
