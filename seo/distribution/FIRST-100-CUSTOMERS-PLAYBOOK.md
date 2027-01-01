# DawaReady — First 100 Active UP Medical Store Customers Playbook

**Version:** 1.0 | **Date:** 2 January 2027  
**Product:** DawaReady (`https://dawaready.com`) — operated by Amaklabs  
**Contact:** WhatsApp `+91 70658 24436` | Email `info@amaklabs.com`  
**Target:** **100 active UP medical store customers** within **12 weeks** (plus a clear conversion bridge to paid Growth/Pro recurring revenue).

> **Compliance & Ethics Notice:** DawaReady is a **private software service**, not affiliated with, endorsed by, or approved by the Uttar Pradesh Food Safety and Drug Administration (UP FSDA) or any government department. While corroborated reporting cites UP FSDA directive `FSDA/OC/2026-27/3208` (effective 1 November 2026), the signed circular PDF is not publicly posted on `fsdaup.gov.in`. Every outreach message, ad, and post below advises store owners to confirm live local requirements with their **District Drug Inspector**. We use zero false urgency, zero cure claims, zero guaranteed-compliance promises, and zero astroturfing.

---

## 1. Definition of "100 Active Customers" & Funnel Targets

Because Starter is **free (₹0)**, counting bare signups would inflate progress. We track **three distinct stages** so every number maps to real usage and revenue:

| Stage | Operational Definition | 12-Week Target |
| :--- | :--- | :---: |
| **Raw Lead / Inquiry** | Store owner messages WhatsApp, submits setup request, attends association demo, or starts `/pharmacies/new` | **420–500** |
| **Published Free Starter Store** | Completed Form 20/21 licence + registered pharmacist + initial CSV stock list + reviewed live URL + printed counter QR PDF | **140** |
| **Active Weekly Customer *(North Star)*** | Published store that has **updated/confirmed its stock list at least once in the last 14 days** OR is on a paid plan | **100** |
| **Paid Customer (Growth / Pro / Setup)** | Paying Growth (`₹999/mo` or `₹9,999/yr`), Pro (`₹2,499/mo` or `₹24,999/yr`), or optional Done-For-You Setup (`₹1,499` one-time) | **18–25 paid + 30–40 setup add-ons** |

### Current Pricing Anchors (from `src/lib/plans.ts`)
- **Starter:** **₹0 (Free)** — Licence, pharmacist, searchable weekly CSV stock list, update history, bilingual Hindi+English counter QR standee, staff sign-ins.
- **Growth:** **₹999/month** or **₹9,999/year** *(₹1,989 less than monthly)* — Adds customer availability inquiries/complaints, staff pending list, Hindi+English privacy notice & withdrawable consent.
- **Pro:** **₹2,499/month** or **₹24,999/year** *(₹4,989 less than monthly)* — Adds same-revenue-district Rx delivery orders, registered pharmacist verification gate, Schedule H1/X/NDPS/banned FDC hard exclusions, serially numbered GST cash memo, yearly dark-patterns self-audit log.
- **Multi-Store Discount:** **30% off** Growth/Pro for each additional licensed premises.
- **Optional Done-For-You Setup:** **₹1,499** one-time (we enter store details and prepare the first stock CSV file).

---

## 2. Channel Math: How We Reach 100 Active UP Stores

We intentionally avoid relying on a single paid ad channel. A balanced 5-channel mix keeps Customer Acquisition Cost (CAC) low while compounding organic SEO and AI-search (GEO) brand mentions.

| # | Channel | Weekly Effort | 12-Week Leads | Lead → Published | Published Stores | Active Rate (Weekly CSV) | **Active Stores** | Paid Conv. (from Active) | **Est. Cash Cost** |
| :-: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Meta Click-to-WhatsApp Ads** (`₹200/day`, HI + EN, UP only) | 2 hrs/wk ops + daily replies | 180 | 25% | 45 | 62% | **28** | 18% (5 paid) | ₹16,800 (84 days × ₹200) |
| **2** | **District Chemist Associations** (6 priority UP hubs) | 1 session/2 wks + follow-ups | 90 | 33% | 30 | 77% | **23** | 26% (6 paid) | ₹6,000 (travel/print standees) |
| **3** | **Marg ERP / Vyapar / Billing Resellers & DL Consultants** | 3–5 partner calls/wk | 75 | 35% | 26 | 77% | **20** | 25% (5 paid) | ₹10,000–₹15,000 (commission-only on paid) |
| **4** | **Pharmacist & Store-Owner Referral Loop** (Counter QR + WhatsApp) | Automated weekly prompt | 45 | 40% | 18 | 78% | **14** | 21% (3 paid) | ₹0–₹3,000 (optional print pack perk) |
| **5** | **Organic SEO + GEO Flywheel** (Blog + YouTube/Reddit/Quora/LinkedIn/Medium/Dev.to) | 4 hrs/wk content + replies | 70 | 30% | 21 | 71% | **15** | 20% (3 paid) | ₹0 |
| | **TOTAL** | | **460** | **30.4%** | **140** | **71.4%** | **100** | **22% (22 paid)** | **~₹23k fixed (+ var. comm.)** |

### Conservative Revenue Snapshot at Week 12 (22 Paid + 30 Setup Fees)
- **16 Growth Annual** (or mix equivalent) × ₹9,999 ≈ ₹1,59,984/yr ARR (pro-rated MRR ~₹13,332)
- **6 Pro Annual** (or mix equivalent) × ₹24,999 ≈ ₹1,49,994/yr ARR (pro-rated MRR ~₹12,499)
- **30 Done-For-You Setup Fees** × ₹1,499 = **₹44,970** one-time cash (covers 100% of ad spend + printing + travel with margin to spare!)
- **Note:** Monthly payers lower immediate cash collected vs. annual payers; push annual plans with a clear "save ₹1,989/yr on Growth, ₹4,989/yr on Pro" factual comparison (no fake countdown timers).

---

## 3. Channel-by-Channel Execution Mechanics

### Channel 1: Meta Click-to-WhatsApp Synergy (`ads/ad-setup.md`)
- **Live campaign:** `DawaReady - WhatsApp - UP medical stores` | Ad set: `UP store owners - WhatsApp` | Budget: `₹200/day` | Location: **Uttar Pradesh only** | Ads: `Hindi - WhatsApp` & `English - WhatsApp`.
- **Assumed baseline CPL:** ~₹75–₹110 per initiated WhatsApp chat (`₹16,800 ÷ 180 = ₹93.3/chat`). Re-allocate 70/30 toward whichever language (typically Hindi in Tier-2/3 districts) produces **published stores**, not just cheap chats.
- **Speed-to-lead SLA:** Reply within **15 minutes** during store hours (`9:30 AM – 8:30 PM IST`) using the Hindi/English scripts in [`whatsapp-local-outreach.md`](./whatsapp-local-outreach.md).
- **Qualification filter (first reply):** Ask only 3 things: (1) Store name, (2) District, (3) Billing software used (Marg / Vyapar / Busy / Excel / Manual).
- **Onboarding bridge:** Send `/site/kashi-medicos` (sample page) + direct `/pharmacies/new` link. If the owner hesitates over Excel/CSV, immediately offer the **₹1,499 Done-For-You Setup** ("send us your raw export and licence photo; we prepare the draft for your pharmacist to verify").
- **UTM / Tracking discipline:** Save a WhatsApp Business label for every lead: `SRC-META-HI`, `SRC-META-EN`, `STATUS-DRAFT`, `STATUS-LIVE`, `STATUS-ACTIVE-WK`, `STATUS-PAID`.

### Channel 2: Priority UP District Chemist Associations (6 Hubs)
Focus on 6 dense, accessible UP clusters with active retail & hospital pharmacy markets:

| Hub | Priority Areas / Clusters | Why Prioritize | Target Active Stores (12 Wks) |
| :--- | :--- | :--- | :---: |
| **Lucknow** | Aminabad, Alambagh, Gomti Nagar, Chowk, Kapoorthala | State capital; highest media/regulator awareness + dense hospital cluster | **6** |
| **Varanasi** | Kabir Nagar, Sigra, Lanka (BHU hospital belt), Godowlia | Strong hospital/clinic pharmacy density around BHU & private hospitals | **4** |
| **Kanpur** | Swarup Nagar, Govind Nagar, Civil Lines, Rawatpur | Major wholesale-adjacent retail corridor (remind retail Form 20/21 vs wholesale 20B/21B!) | **4** |
| **Prayagraj** | Civil Lines, Katra, Tagore Town, Naini | Institutional hospitals + dense family-run chemists | **3** |
| **Noida & Ghaziabad** | Sector 18/62/50, Indirapuram, Vaishali, Raj Nagar | Digitally fluent store owners; highest **Growth/Pro** paid conversion potential | **4** |
| **Agra** | Sanjay Place, Kamla Nagar, Dayalbagh, Tajganj | Tourism + multi-branch local chemist networks (30% extra-store discount fit) | **2** |

- **Playbook per district:**
  1. Approach the District Chemist & Druggist Association secretary / local pharmacy WhatsApp group admin politely as a **private UP-focused software builder** offering a **free 20-minute educational briefing** on digital disclosure checklists & CSV export workflows (NOT a "government seminar").
  2. Hand out 25 printed 1-page checklists (see Section 6 of [`whatsapp-local-outreach.md`](./whatsapp-local-outreach.md)) featuring a live sample QR code to scan right there.
  3. Onboard **2–3 volunteer stores live on a phone** during the Q&A so members see it takes <10 minutes with zero coding.
  4. **Never** pitch wholesale-only Form 20B/21B dealers for retail patient pages — flag that distinction openly to build instant trust.

### Channel 3: Marg ERP / Vyapar / Billing-Software Resellers & Drug-Licence Consultants
Local IT technicians, Marg/Vyapar/Busy dealers, and pharmacy licence/GST consultants already visit **15–30 medical stores every week** and are trusted advisors.
- **Offer (transparent, non-kickback):**
  - Partner helps store owners export CSV stock lists and set up their DawaReady page.
  - **Commission structure:** **₹0** for free Starter *(so partners never spam low-intent signups)*; **25% of first-year paid SaaS fee** (₹2,500 on annual Growth, ₹6,250 on annual Pro, or 20% recurring) + **₹300 flat** per verified ₹1,499 Done-For-You Setup referred.
  - *Alternative perk for goodwill-focused DL consultants:* Co-branded educational checklist PDF ("Prepared in consultation with...") — no hidden referral fees or pharmacist-ethics violations (`PPR 2015 Reg. 12.1` prohibits pharmacist referral rebates; keep partnerships strictly with **software resellers/IT vendors/general business consultants**, NOT prescribing doctors or pharmacists for patient referrals).
- **Target:** Sign **8–10 active local resellers** across the 6 hubs; even **2 active stores per partner** yields **20 active stores**.

### Channel 4: Pharmacist & Store-Owner Referral Loop (Product-Led)
- Every live **Starter** store's public page (`/site/<slug>`) and **printed Hindi+English counter QR standee** sits on the billing counter daily — visible to neighbouring chemists, medical reps (MRs), visiting doctors, and multi-branch owners.
- **Trigger moment:** Send the referral message **only after** the store completes its **2nd consecutive weekly stock update** (when the owner already sees the workflow works smoothly).
- **Non-dark-pattern incentive:** Offer a free formatted A4 laminated counter-standee PDF design check or **1 month free on Growth** (for existing paid stores) when a referred UP pharmacy goes live and updates stock once. Never ask for fake reviews or coerced shares.

### Channel 5: Reddit / YouTube / LinkedIn / Quora / Medium / Dev.to GEO Flywheel
Per Ahrefs' December 2025 study of 75,000 brands (cited in `seo-geo`):
- **Brand mentions correlate ~3x more strongly with AI citations than backlinks** (Domain Rating correlation `~0.266`).
- **YouTube mentions** show the strongest correlation (`~0.737`), followed by **Reddit**, **Wikipedia**, and **LinkedIn**.
- **Execution cadence:**
  - Every new blog guide on `dawaready.com/blog/...` gets **1 short-form YouTube/Reel video** + **1 LinkedIn post** + **1 Quora answer** (where natural) + **1 canonicalized Medium/Dev.to companion** (for flagship technical/compliance guides).
  - Track weekly whether Google AI Overviews, ChatGPT, and Perplexity cite `dawaready.com` or mention `DawaReady` for target queries like *"UP pharmacy online disclosure website"* and *"medical store weekly stock CSV upload"*.

---

## 4. Week-by-Week 12-Week Execution Roadmap

| Weeks | Focus Phase | Concrete Weekly Actions | Cumulative Target (Published / **Active**) |
| :--- | :--- | :--- | :---: |
| **W1–W2** | **Foundation & Lucknow Pilot** | • Verify Meta Click-to-WhatsApp ads (`HI` + `EN`, `₹200/day`, UP only) & reply SLA<br>• Onboard first **5 pilot stores** hands-on (via WhatsApp + 1 Lucknow visit) to record real CSV quirks (Marg/Vyapar column headers)<br>• Publish YouTube Script 1 (Hindi) + LinkedIn Post 1 + Reddit Post 1 (`r/indianstartups`)<br>• Build contact list of 20 Marg/Vyapar resellers & 6 District Chemist Association secretaries | 12 published / **6 active** |
| **W3–W4** | **Association Launch + Partner Outreach** | • Run first **2 association demos** (Lucknow & Kanpur)<br>• Call/WhatsApp 15 Marg/Vyapar/Busy resellers; sign first **3 active partners**<br>• Publish Medium Article 1 (canonical → `up-fsda-pharmacy-website-requirements-2026`) + Dev.to Article 2 (canonical → `weekly-medicine-stock-list-csv-guide`)<br>• Publish YouTube Script 2 (Hinglish CSV walkthrough) + 2 Quora answers + LinkedIn Posts 2–3<br>• Start Friday morning weekly stock-update reminder ritual for all live stores | 32 published / **18 active** |
| **W5–W6** | **Varanasi & Prayagraj Push + Meta Optimization** | • Audit W1–W4 Meta ad cost per **published store**; pause losing creative/audience tweaks, sharpen top-performing Hindi or English copy<br>• Run **2 association/distributor briefings** (Varanasi & Prayagraj)<br>• Launch **Reddit Post 2** (`r/lucknow` / `r/varanasi` civic/local angle) & **Reddit Post 3** (`r/Indiabusiness`)<br>• Sign 3 more billing resellers (total 6)<br>• Send first **Referral Ask** to W1–W3 stores that completed 2+ weekly updates | 58 published / **36 active** |
| **W7–W8** | **NCR (Noida/Ghaziabad) + Paid Growth Conversion Sprint** | • Run **Noida/Ghaziabad** outreach focused on busy retail stores & clinics (strongest **Growth** & **Pro** fit)<br>• Publish YouTube Script 3 (English) + LinkedIn Posts 4–5 + 3 Quora answers<br>• Audit all live Starter stores with >100 stock items or active customer inquiries — send 1 polite, personalized Growth upgrade walkthrough (zero pressure)<br>• Launch **Reddit Post 4** (`r/pharmacy` / `r/pharmacists` compliance workflow sharing) | 84 published / **56 active** |
| **W9–W10** | **Agra Hub + Retention & Churn Hardening** | • Run **Agra** multi-branch chemist outreach (highlight **30% extra-store discount**)<br>• Call every published store inactive >10 days — diagnose CSV friction and fix it (or offer ₹1,499 first-file cleanup)<br>• Refresh 2 anonymized case metrics ("X UP stores using weekly CSV exports; top 3 column-mapping mistakes fixed") across blog, LinkedIn & WhatsApp<br>• Push second wave of partner referrals | 112 published / **78 active** |
| **W11–W12** | **Sprint to 100 Active + Annual Paid Close** | • Re-engage all **40–60 incomplete drafts** (`STATUS-DRAFT`) with 10-minute WhatsApp screen-share help<br>• Run polite Q1 wrap-up check-in with hospital/in-patient stores on PTR/PTC & Growth/Pro readiness<br>• Audit AI-search citations (Google AIO, ChatGPT, Perplexity) for 10 target queries<br>• Document Q2 playbook (tier-2 UP districts: Meerut, Gorakhpur, Bareilly, Jhansi, Aligarh, Moradabad) | **140 published / 100 active / 18–25 paid** |

---

## 5. Funnel Tracking Sheet Template (Google Sheets / Airtable / CSV)

Copy these headers directly into a spreadsheet tab named `DawaReady_Leads_UP`:

```csv
lead_id,date_added,store_name,owner_name,district,store_type,licence_form,billing_software,source_channel,language,phone_whatsapp,stage,draft_started_date,live_url,qr_printed,last_stock_update,consecutive_weekly_updates,plan_tier,setup_fee_paid,partner_name,next_followup_date,notes
DR-001,2027-01-03,Example Medical Store,Rajesh Sharma,Lucknow,Retail,Form 20/21,Marg ERP,META-HI,HI,+91XXXXXXXXXX,ACTIVE-WK,2027-01-03,https://dawaready.com/site/example-medical,Yes,2027-01-10,2,Starter,No,,2027-01-17,Asked about Growth inquiries
DR-002,2027-01-04,Example Hospital Pharmacy,Anil Verma,Varanasi,Hospital,Form 20/21,Busy,ASSOC-VAR,EN,+91XXXXXXXXXX,PAID,2027-01-04,https://dawaready.com/site/example-hospital,Yes,2027-01-11,2,Growth-Yr,Yes,Varanasi Dist Assoc,2027-01-25,Confirmed PTR/PTC with DDI
```

### Weekly KPI Scorecard (Update Every Monday Morning)

| Metric | W1–2 | W3–4 | W5–6 | W7–8 | W9–10 | W11–12 | Target Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| New Leads (All Channels) | | | | | | | **460** |
| Meta Ad Spend (₹) | | | | | | | **₹16,800** |
| Meta Cost / Live Store (₹) | | | | | | | **≤ ₹375** |
| Drafts Started (`/pharmacies/new`) | | | | | | | **220** |
| Stores Published Live | | | | | | | **140** |
| Counter QR Standee Printed (`Yes`) | | | | | | | **120+** |
| **Active Weekly Stores (≤14d CSV)** | | | | | | | **100** |
| Paid Growth / Pro Stores | | | | | | | **18–25** |
| ₹1,499 Setup Fees Closed | | | | | | | **30** |
| Brand Mentions Logged (YT/Reddit/LI/Quora) | | | | | | | **25+** |

---

## 6. Guardrails & Stop-Doing Rules

- **Do NOT** buy bulk scraped phone lists or blast unsolicited WhatsApp messages (risks WhatsApp Business ban + destroys brand trust + violates DPDP notice principles).
- **Do NOT** promise "FSDA approval", "government-verified badge", or "guaranteed inspection safety" in any call, WhatsApp chat, or partner pitch.
- **Do NOT** run paid search/social ads for Prescription/Schedule H/H1/X drugs or cure claims (`DMR Act 1954`).
- **Do NOT** offer referral rebates to registered pharmacists for patient orders (`PPR 2015 Reg. 12.1`). Keep reseller commissions strictly on B2B SaaS subscriptions referred by IT/billing partners.
- **Do NOT** confuse free signups with activation: every store gets a polite Friday morning stock-check reminder so "Active Weekly Customers" grows honestly.
