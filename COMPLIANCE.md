# Pharmacy Website Compliance Requirements (`pharmacy-app`)

**As of:** 28 December 2026  
**Primary Source:** [`../req.md`](../req.md)  
**Scope:** Retail medical stores / chemists & hospital / in-patient pharmacies in India (anchored on the active **Uttar Pradesh FSDA directive** + all-India central rules).

> **Legal Disclaimer:** This checklist is engineering and client-onboarding guidance prepared from regulatory research as of **28 December 2026**. It is **not** formal legal advice. Confirm live enforcement interpretations with your District Drug Inspector, State Licensing Authority, FoSCoS, and qualified Indian healthcare counsel before launching transactional flows.

---

## Legal Status Overview

- **All-India Central Law:** No central statute requires an ordinary brick-and-mortar retail pharmacy to own a website. Central drug, advertising, privacy, tax, and e-commerce laws trigger *when* a store publishes a website, collects personal data, or sells online.
- **Uttar Pradesh (Only Active State Mandate — 1 of 36 jurisdictions):** UP FSDA directive cited as **`FSDA/OC/2026-27/3208`** (1 Oct / 6 Oct 2026) and **`FSDA/26-27/838`** (1 Oct 2026), **effective 1 November 2026**. Active statewide inspection drives ran through Nov–Dec 2026 (**31 Dec 2026** reported target for remaining hospital/in-patient pharmacies). **Disclosure-only** — online checkout is **not** mandated.
  - *Caveat:* The signed circular PDF is not publicly posted on `fsdaup.gov.in`; requirements reflect corroborated reporting. Most sources limit PTR/PTC price tables to hospital/in-patient pharmacies (one tracker differed) — keep PTR/PTC toggleable and confirm locally with the District Drug Inspector.

---

## 1. Starter Tier — Disclosure-Only Website (Mandatory Baseline)

Applies to every retail or hospital pharmacy running a public disclosure site (no cart, no forms, no third-party trackers):

- [ ] **Accurate store identity & signboard title (`Drugs Rules 65(15)`, `D&C Act s. 18`):** Match site identity to the physical signboard and licence:
  - `"Pharmacy"` = registered pharmacist + compounding / Schedule N compliance
  - `"Chemists and Druggists"` = no compounding
  - `"Drugstore"` = restricted non-pharmacist licence
  - **Never** market retail sales to patients on wholesale Forms `20B` / `21B` / `20G`.
- [ ] **Drug Licence numbers (`UP FSDA`):** Display valid **Form 20** (general) and **Form 21** (Schedule C/C1) retail licence numbers (`Form 20F` if Schedule X applies).
- [ ] **Licence holder & premises (`UP FSDA`):** Legal licence holder name and complete licensed premises address (must match physical licence under `Rule 62`).
- [ ] **Appointed registered pharmacist (`UP FSDA`, `PPR 2015 Reg. 3.3 & 12.1`):**
  - Full name
  - **UP State Pharmacy Council** (or applicable SPC) registration number
  - Plain, non-promotional identification photograph (no cure boasts, endorsements, or promotional self-photos)
- [ ] **Weekly-updated medicine stock list (`UP FSDA`):** Searchable public stock directory displaying a prominent **last-updated date/timestamp** (refresh at least every 7 days; CSV/Excel upload workflow recommended).
- [ ] **Billing-counter access (`UP FSDA`):** Display the website URL and/or a **scannable QR code** visibly at the billing counter (bilingual Hindi + English sign, printed from **Counter QR** in the dashboard).
- [ ] **Hospital / In-Patient Pharmacy extra disclosures (`UP FSDA`, toggleable):**
  - **Manufacturer name**
  - **Brand name** and **Generic name**
  - **PTR (Price to Retailer)** — purchase rate
  - **PTC (Price to Consumer)** — selling rate *(subject to DPCO 2013 ceiling caps)*
- [ ] **Companies Act landing-page footer — *if Pvt Ltd / Ltd* (`s. 12` r/w `Rule 26(1)`):** Legal name, registered office address, **CIN**, telephone, fax (if any), email, and query/grievance contact **on the home page** (not applicable to sole proprietorships, partnerships, or LLPs).
- [ ] **Net quantity beside retail prices (`LM Act s. 18(2)`):** Include net quantity whenever displaying a retail sale price for any non-exempt pre-packaged commodity.
- [ ] **Recommended trust & physical-counter helpline references:** Form V price-list link (`DPCO 2013` physical premises duty), **PvPI ADR toll-free `1800-180-3024`** (`PSUR-13011(14)/3/2025-eoffice`), and **MANAS narcotics helpline `1933`** (`IC-19013/9/2026-eoffice`, Eng/Hindi).
- [ ] **Zero third-party trackers on pure disclosure tier:** Avoid analytics scripts, ad pixels, or lead forms unless activating SPDI/DPDP & CERT-In compliance below.

---

## 2. Growth Tier — Adding Contact Forms, Inquiries, WhatsApp Leads or Analytics

Triggered the moment a website collects *any* digital personal data (callback forms, availability inquiries, logins, WhatsApp leads, or analytics):

- [ ] **SPDI Rules, 2011 *(in force until 13 May 2027)*:** Publish Privacy Policy (`Rule 4`), obtain prior consent, name a **Grievance Officer** (1-month redressal, `Rule 5(9)`), restrict third-party disclosures (`Rule 6`), and maintain reasonable security (`Rule 8`).
- [ ] **DPDP Act, 2023 & DPDP Rules, 2025 *(Phase 3 core duties eff. 13 May 2027; penalties up to ₹250 Cr)*:**
  - **Standalone, plain-language Notice & Consent (`ss. 5–6`, `Rule 3`):** Itemised data & specified purpose; free, specific, informed, unconditional, unambiguous affirmative action (unchecked box by default); withdrawal as easy as giving.
  - **Multilingual option (`ss. 5(3), 6(3)`):** Offer notice/consent in **English or any of the 22 Eighth Schedule languages**.
  - **Grievance contact & nomination (`ss. 8(9), 13–14`, `Rule 9`, `Rule 14(3)`):** Publish business contact details of a person/DPO, resolve grievances within published period **≤90 days**, and support nomination.
  - **Children `<18` (`s. 9`, `Rules 10–12`):** Verifiable parental/guardian consent + **strict ban on tracking, behavioural monitoring, and targeted ads** (standalone retail/e-pharmacies are *not* explicitly exempted under 4th Schedule Part A).
  - **Security & breach clocks (`ss. 8(5)–(6)`, `Rules 6–7`):** Encryption/masking/access controls, **minimum 1-year log & personal-data retention**, and **zero-harm-threshold breach notice** (*users without delay + DPB initial without delay & detailed within **72 hours***).
  - **Erasure carve-out (`s. 8(7)`):** Erase data on withdrawal/purpose end *except* where statutory retention applies (e.g., 5-year Rx records).
- [ ] **CERT-In Cyber Security Directions, 2022 *(in force — no small-business carve-out)*:**
  - Report listed cyber incidents within **6 hours**
  - Retain rolling **180 days of ICT logs in India**
  - Sync system clocks to **NIC/NPL NTP** (`samay1/2.nic.in`, `time.nplindia.org`)
  - Designate a **Point of Contact (PoC)** notified to `info@cert-in.org.in`

---

## 3. Pro Tier — Transactional, Rx-Upload & Doorstep Delivery

Everything in **Starter + Growth**, **plus** all of the following:

### A. Doorstep Delivery & Drug Rules (`G.S.R. 220(E)`, `Rule 65`, `Pharmacy Act`)
- [ ] **Licensed retail store fulfillment (`Rule 62`, `G.S.R. 220(E)`):** Fulfill every order from a specific licensed **Form 20 / 21** retail store (never an unlicensed warehouse or wholesale licence).
- [ ] **Same-revenue-district gate (`G.S.R. 220(E)`):** Restrict Schedule H doorstep delivery strictly to the store's **same revenue district**.
- [ ] **Registered Rx-receiving email ID (`G.S.R. 220(E)`):** Register the store's Rx email ID with the Licensing Authority (confirm locally in writing before substituting app/WhatsApp upload).
- [ ] **Rx validity age (`G.S.R. 220(E)`):** Reject prescriptions older than **7 days (acute)** or **30 days (chronic)**.
- [ ] **Hard online exclusions:** Block all of the following from doorstep delivery:
  - **NDPS** substances
  - **Schedule X** drugs
  - **Schedule H1** drugs — including **Pregabalin** (`G.S.R. 377(E)`, Entry 51, **eff. 16 Nov 2026**) and **oral liquids >12% v/v alcohol in >30 ml packs** (`G.S.R. 607(E)`, Entry 52, **eff. ~9 Jan 2027**)
  - **Banned `s. 26A` FDCs** (incl. 16 FDCs banned Jun 2026)
  - Physician samples & government-supply stock (`Rule 65(18)`), expired stock (`Rule 65(17)`)
  - Do *not* treat cough syrups as Schedule K exempt (`G.S.R. 477(E)`, removed Jun 2026)
- [ ] **Registered pharmacist verification gate (`Rule 65(2), (9)–(11A)`, `Pharmacy Act s. 42`):** Block checkout/dispatch until a registered pharmacist validates `Rule 65(10)` Rx fields. **No auto-approved / AI prescriptions.** Enforce **no substitution (`Rule 65(11A)`)** and repeat-dispensing endorsement (`Rule 65(11)`).
- [ ] **Telemedicine e-Rx checks (`TPG 2020`):** Validate Lists **O** (OTC), **A** (first consult video; refills OK), **B** (follow-up post in-person), **Prohibited** (never Sch. X / NDPS), plus explicit patient consent before direct pharmacy routing.
- [ ] **AYUSH Schedule E(1) Rx gate *(Advisory)*:** Require valid ASU practitioner Rx for Schedule E(1) ingredients (e.g., *Bhanga / Vijaya*).
- [ ] **Cold-chain, pricing, billing & record retention:**
  - Price ≤ MRP or DPCO ceiling, whichever is lower (`DPCO Para 26`)
  - Cold-chain / label storage compliance (`Rule 65(17)`) & CPM+PE `<4 yrs` warning (`S.O. 4595(E)`)
  - Serially numbered cash/credit memo sent by return email (`G.S.R. 220(E)`)
  - Retain: **Rx & patient records 5 years** (`PPR 6.2`, copies within 72h), **Sch. H1 register 3 years** (`Rule 65(3)(1)(h)`), **Sch. X duplicate Rx 2 years** (`Rule 65(9)`), other records ≥2 years (`Rule 65(6)–(7)`)
  - 10-point patient counselling (`PPR Reg. 9.3`)

### B. Consumer Protection (E-Commerce) Rules, 2020 + 2026 Amendment (`G.S.R. 789(E)`, eff. 1 Jan 2027)
- [ ] **Rule 4 entity & grievance disclosures:** Legal name, HQ + all branch addresses, email/phone, named **Grievance Officer** (**48h** ack + **recorded copy of complaint** + **1-month** redressal).
- [ ] **Rule 4(7) National Consumer Helpline (NCH):** Mandatory NCH convergence partnership (*"best-effort"* removed).
- [ ] **Rule 4(6) Country of Origin:** Full, complete country-of-origin name + imported-goods identification.
- [ ] **Rule 4(11)(c) & 4(12):** Search/ranking transparency & clear labelling of sponsored listings.
- [ ] **Rule 4(13) 30-day prior price:** Display lowest price in preceding **30 days** beside every announced discount/price cut.
- [ ] **Rule 4(14) Invoice font parity:** Seller name on invoices must match platform name font size (*applies to ALL e-commerce entities*).
- [ ] **Rule 4(15) Dark Patterns self-audit:** Binding compliance with Dark Patterns Guidelines 2023, **annual self-audit**, and **prominently displayed compliance certificate**.
- [ ] **Rule 7(1)(a) Inventory entity disclosures:** Pre-purchase return/refund/exchange/warranty/delivery/payment/PSP/total-price breakup, plus **`"best before or use before date"`** and **`"cost of return shipping"`**.
- [ ] *(If operating as a marketplace only:)* `Rule 5(6)` data-use limits, `Rule 5(7)` no unrelated bundled fees, `Rule 6(5)(j)` seller GSTIN/MSME display, **IT Intermediary Rules (`G.S.R. 120(E)`)** compressed clocks (`3h` / `2h` / `36h` / `7d`) + SGI AI-media provenance labelling, and `0.5%` CGST `s. 52` TCS.

### C. Legal Metrology, GST, FSSAI & Medical Devices
- [ ] **LMPC Rules, 2011 (`Rule 6(10)` & `6(10A)`):** Mandatory for **OTC toiletries/cosmetics, hygiene items, supplements, and regulated medical devices** (glucometers, BP monitors, thermometers, oximeters, nebulizers — DPCO drugs are exempt *except* medical devices). Display manufacturer/packer/importer, CoO, generic name, net qty, MRP incl. taxes, unit sale price, best-before, consumer care. Plan **searchable & sortable CoO filter (`Rule 6(10A)`, `G.S.R. 312(E)`)** for **1 Jul 2027**.
- [ ] **GST (`CGST Rules 46 & 48(4)`):** Tax invoices with GSTIN, FY serial, HSN (`4` digits ≤₹5 Cr / `6` digits >₹5 Cr), **5%** GST rate for most medicines (HSN 3004) & medical devices (HSN 9018–9022), **Nil** on **36** specified life-saving drugs (56th GST Council, eff. 22 Sep 2025). B2B IRN **e-invoicing** if PAN AATO `>₹5 Cr`.
- [ ] **FSSAI (Supplements / Nutraceuticals / Wellness Foods):** Display **14-digit FSSAI licence/reg. no.**; label-matched claims (*"NOT FOR MEDICINAL USE"*); **30% or 45 days remaining shelf life** on delivery (advisory); confirm Central E-Commerce licence requirement on FoSCoS. *(Maharashtra Food Section Order `COMM/COMPORDER/NUTRA/1878/2026`, 20 Nov 2026, binds pharmacies & e-commerce regardless of turnover.)*
- [ ] **Medical Devices Rules, 2017:** Existing retail `Form 20/21` covers medical devices (`Rule 87`); **device-only** sellers without a drug licence must hold **Form MD-42**.

---

## 4. Strictly Prohibited Content, Products & Dark Patterns

- **DMR Act, 1954 (`ss. 3–5`) & Drugs Rules `106` / Sch. J:** Zero cure/treatment claims across pages, blogs, FAQs, metadata, or SEO landing pages for the **54 Scheduled diseases** (diabetes, cancer, BP, obesity, asthma, AIDS, etc.), sexual pleasure/vitality, contraception/miscarriage, menstrual disorders, or magic remedies.
- **Surrogate & Ayush claims:** No surrogate *"disease awareness"* ads for Rx drugs (e.g., **GLP-1 weight-loss drugs**; CDSCO 10 & 27 Mar 2026 circulars). No *"Ayush-approved"*, *"100% safe"*, *"no side effects"*, or *"permanent cure"*.
- **Vague / exaggerated discount banners:** Prohibited under `CPA 2019`, `Kerala HC 2026:KER:44187`, and `TN Advisory 13668/E4/2026` (no *"Up to 50–80% Off"* banners).
- **Pharmacist ethics (`PPR 2015 Reg. 12.1`):** No pharmacist endorsements, testimonials, cure boasts, referral rebates, or promotional self-photos.
- **All 13 CCPA Dark Patterns (2023 Guidelines):** *False Urgency, Basket Sneaking, Confirm Shaming, Forced Action, Subscription Trap, Interface Interference, Bait & Switch, Drip Pricing, Disguised Advertisements, Nagging, Trick Wording, SaaS Billing, Rogue Malwares.*

---

## 5. Accessibility (`RPwD Act, 2016 s. 46` & `BIS IS 17802`)

- [ ] Build to **IS 17802 / WCAG 2.1 AA**: semantic HTML landmarks, alt text, sufficient contrast, keyboard navigation, explicit form labels, inline errors, and accessible/OCR-tagged PDF exports.
- [ ] Monitor **Draft RPwD (Amendment) Rules, 2026 (`S.O. 3962(E)`)** — SC hearing **20 Jan 2027** (would require public Accessibility Conformance Report + Accessibility Grievance Officer + phased 12/18/24-mo timeline).

---

## 6. Upcoming Compliance Cliff Dates

| Date | Requirement |
| :--- | :--- |
| **31 Dec 2026** | Reported UP FSDA statewide target for remaining hospital/in-patient pharmacies |
| **1 Jan 2027** | **CP (E-Commerce) Amendment Rules, 2026 (`G.S.R. 789(E)`)** enter into force |
| **~9 Jan 2027** | **`G.S.R. 607(E)`** moves oral liquids `>12% v/v` alcohol in `>30 ml` packs to **Schedule H1 (Entry 52)** |
| **20 Jan 2027** | Supreme Court return date for **Draft RPwD Amendment Rules, 2026 (`S.O. 3962(E)`)** |
| **13 May 2027** | **DPDP Act 2023 / Rules 2025 Phase 3** + repeal of IT Act `s. 43A` (SPDI Rules) |
| **30 Jun 2027** | **Jan Vishwas Act, 2026** drug civil-penalty tranche (`S.O. 3286(E)`) |
| **1 Jul 2027** | **`LMPC Rule 6(10A)`** CoO filter (`G.S.R. 312(E)`) + **Sch. H2** QR (vaccines/NDPS/anticancer) + reported FSSAI Labelling & Display e-comm date |
| **1 Jul 2028** | **Sch. H2** QR/barcode expansion to antimicrobials (`G.S.R. 506(E)`) |
