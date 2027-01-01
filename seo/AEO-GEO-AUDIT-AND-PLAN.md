# DawaReady — AEO & GEO Optimization Audit & Action Plan

**Date:** 2 January 2027 · **Domain:** `https://dawaready.com` · **Region:** Uttar Pradesh, India

---

## 1. Why Gemini, ChatGPT, Claude & Perplexity Aren't Showing DawaReady Yet

Checking live production (`https://dawaready.com`) revealed the exact root causes:

1. **Deployment lag:** `https://dawaready.com/free-fsda-website` returned **HTTP 404** because commit `49d1dfb` (and now this AEO/GEO upgrade) has not finished deploying to production yet.
2. **Search & AI index lag:** Search/AI answer engines cannot cite a domain until it is **indexed in Google** (powers Gemini + AI Overviews) and **Bing** (powers ChatGPT Search + Microsoft Copilot) and discovers URLs via submitted sitemaps.
3. **Missing third-party brand mentions:** Per Ahrefs' December 2025 study of 75,000 brands, **brand mentions correlate ~3x more strongly with AI citations than backlinks** (YouTube ~0.737, Reddit high, LinkedIn moderate, Domain Rating ~0.266). A brand-new domain with zero published videos, articles, or community mentions won't appear in unprompted AI recommendations yet.
4. **Missing `FAQPage` JSON-LD, `llms-full.txt`, and `Claude-Web`/`Google-Extended` crawler rules:** Fixed in code in this release.

---

## 2. Keyword Tiers & AEO Question Map (`seo-aeo-keyword-research`)

### Seed Keywords
`UP FSDA pharmacy website` · `free medical store website Uttar Pradesh` · `pharmacy counter QR code UP` · `weekly medicine stock list CSV` · `Form 20 21 drug licence online display`

### Priority Tiers
| Tier | Keyword | Intent | Owning URL |
| :--- | :--- | :--- | :--- |
| **Tier 1** | `free fsda website for up pharmacy` | Commercial | `/free-fsda-website` |
| **Tier 1** | `up fsda pharmacy website requirements 2026` | Informational | `/blog/up-fsda-pharmacy-website-requirements-2026` |
| **Tier 1** | `free online page for medical store uttar pradesh` | Commercial | `/blog/free-online-page-medical-store-uttar-pradesh` |
| **Tier 1** | `pharmacy billing counter qr code hindi english` | Informational | `/blog/pharmacy-billing-counter-qr-code-guide` |
| **Tier 1** | `weekly medicine stock list csv marg vyapar` | How-to | `/blog/weekly-medicine-stock-list-csv-guide` |
| **Tier 1** | `form 20 21 drug licence pharmacist display online` | Informational | `/blog/form-20-21-drug-licence-pharmacist-display-guide` |
| **Tier 1** | `up medical store ka free online page kaise banaye` | Informational (HI) | `/blog/up-medical-store-online-page-hindi-guide` |
| **Tier 2** | `free pharmacy website uttar pradesh` | Commercial | `/` |
| **Tier 2** | `hospital pharmacy ptr ptc website up` | Commercial | `/free-fsda-website` |
| **Tier 3** | `pharmacy website India` / `medical store software UP` | Broad | Future expansion |

### 15 AEO Question Queries (Target AI Extraction)
| # | Question Query | Target Answer Format | Target Page |
| :--- | :--- | :--- | :--- |
| 1 | What is the UP FSDA pharmacy website directive? | 140-word definition block | `/free-fsda-website` |
| 2 | Is a pharmacy website free for UP medical stores? | Direct number (`₹0`) + bullets | `/` & `/free-fsda-website` |
| 3 | Which is better for a UP pharmacy: DawaReady, a paid agency, or a marketplace? | Comparison table | `/free-fsda-website` |
| 4 | What details must be shown on a UP pharmacy disclosure page? | Checklist bullets | `/blog/up-fsda-pharmacy-website-requirements-2026` |
| 5 | Does a UP medical store need online payment checkout? | Direct "No" + 2 sentences | `/free-fsda-website` |
| 6 | Is DawaReady approved by UP FSDA? | Direct "No" + disclaimer | `/free-fsda-website` |
| 7 | How do I export a weekly medicine stock list CSV from Marg or Vyapar? | Numbered steps | `/blog/weekly-medicine-stock-list-csv-guide` |
| 8 | What pharmacist photo rules apply under PPR 2015 Reg. 12.1? | Plain definition + rule note | `/blog/form-20-21-drug-licence-pharmacist-display-guide` |
| 9 | Can wholesale Form 20B/21B licences be shown on a retail store page? | Direct "No" + explanation | `/blog/form-20-21-drug-licence-pharmacist-display-guide` |
| 10 | What should be printed on a pharmacy billing counter QR standee? | Spec list + bilingual format | `/blog/pharmacy-billing-counter-qr-code-guide` |
| 11 | Do hospital pharmacies in UP need to show PTR and PTC online? | Qualified answer + DDI caveat | `/free-fsda-website` |
| 12 | Where is DawaReady data stored? | Direct answer (Mumbai `ap-south-1`) | `/` & `/free-fsda-website` |
| 13 | What happens if a DawaReady paid plan stops? | Direct policy summary | `/` & `/free-fsda-website` |
| 14 | Do customers need an app to scan a pharmacy counter QR code? | Direct "No" + mobile browser note | `/free-fsda-website` |
| 15 | UP मेडिकल स्टोर का फ्री ऑनलाइन पेज कैसे बनाएं? | Hindi TL;DR + steps | `/blog/up-medical-store-online-page-hindi-guide` |

**Cannibalization Check:** `/` owns broad `"Free UP pharmacy website & counter QR"`; `/free-fsda-website` owns `"Free FSDA website & disclosure checklist"`; each `/blog/[slug]` owns its exact sub-topic. Zero overlapping primary targets.

---

## 3. Title & Meta Description Variants (`seo-aeo-meta-description-generator`)

### Homepage (`/`)
| Variant | Title Tag (≤60c) | Meta Description (≤155c) |
| :--- | :--- | :--- |
| **V1 Benefit (LIVE)** | `Free UP Pharmacy Website & Counter QR \| DawaReady` (49c) | `Publish your UP medical store’s Form 20/21 licence, registered pharmacist, and weekly CSV stock list with a bilingual counter QR. Start free today.` (145c) |
| **V2 Question** | `Need a Free UP Pharmacy Website? \| DawaReady` (44c) | `Need an online page for your UP medical store? Show Form 20/21 licences, pharmacist details, weekly stock, and a counter QR free. Set up today.` (142c) |
| **V3 Specificity** | `₹0 UP Medical Store Website & QR Sign \| DawaReady` (49c) | `Built for UP pharmacies: ₹0 Starter page with zero ad trackers, row-checked CSV stock updates, and a Hindi + English QR standee. Start free now.` (144c) |

### Pillar Landing Page (`/free-fsda-website`)
| Variant | Title Tag (≤60c) | Meta Description (≤155c) |
| :--- | :--- | :--- |
| **V1 Benefit (LIVE)** | `Free FSDA website and counter QR for UP pharmacies` (+ template = 62c; keep concise) | `Set up your UP pharmacy’s Form 20/21 licence, pharmacist & weekly CSV stock page with a bilingual counter QR. Starter plan is ₹0 — start free today.` (148c) |
| **V2 Question** | `What Goes on a Free UP FSDA Pharmacy Website?` (45c) | `Unsure what UP’s FSDA order asks for? Get a plain-English checklist, comparison vs. ₹30k agencies, and a free ₹0 Starter page. Check yours now.` (144c) |
| **V3 Specificity** | `Free FSDA Page + Bilingual QR in 3 Steps` (40c) | `Form 20/21 licences, PPR 12.1 pharmacist ID, weekly CSV stock & printable A4 Hindi/English QR — hosted in Mumbai at ₹0 Starter. Create your page.` (145c) |

---

## 4. Internal Linking & Orphan Audit (`seo-aeo-internal-linking`)

- **Orphan check:** **0 orphans.** Every indexable route (`/`, `/free-fsda-website`, `/blog`, and all 6 `/blog/[slug]`) has multiple incoming internal links.
- **Anchor cannibalization check:** Every Cluster → Pillar link to `/free-fsda-website` uses a **unique descriptive anchor phrase** mapped per slug in `src/app/blog/[slug]/page.tsx` (`PILLAR_LINK_MAP`). Zero `"click here"` / `"read more"` anchors.

| Link Type | Source | Target | Exact Anchor Text |
| :--- | :--- | :--- | :--- |
| **Contextual Boost** | `/` header & footer | `/free-fsda-website` | `FSDA website` / `Free FSDA website` |
| **Contextual Boost** | `/blog` Pillar Banner | `/free-fsda-website` | `Open overview` (paired with heading `Free UP FSDA pharmacy website & counter QR overview`) |
| **Cluster → Pillar** | `up-fsda-pharmacy-website-requirements-2026` | `/free-fsda-website` | `free UP pharmacy disclosure website & counter QR overview` |
| **Cluster → Pillar** | `free-online-page-medical-store-uttar-pradesh` | `/free-fsda-website` | `DawaReady UP pharmacy Starter page checklist` |
| **Cluster → Pillar** | `pharmacy-billing-counter-qr-code-guide` | `/free-fsda-website` | `bilingual counter QR & free pharmacy page setup` |
| **Cluster → Pillar** | `weekly-medicine-stock-list-csv-guide` | `/free-fsda-website` | `UP FSDA pharmacy website & weekly stock disclosure hub` |
| **Cluster → Pillar** | `form-20-21-drug-licence-pharmacist-display-guide` | `/free-fsda-website` | `Form 20/21 licence & pharmacist online page builder` |
| **Cluster → Pillar** | `up-medical-store-online-page-hindi-guide` | `/free-fsda-website` | `यूपी फ़ार्मेसी के लिए मुफ़्त FSDA वेबसाइट और काउंटर QR पेज` |
| **Pillar → Cluster** | `/free-fsda-website` Guides grid | All 6 `/blog/[slug]` | Full article titles |
| **Cluster → Cluster** | Each `/blog/[slug]` Related Guides | 3 related `/blog/[slug]` | Full article titles |

---

## 5. Schema Inventory (`seo-aeo-schema-generator`)

All JSON-LD blocks are **server-rendered**, escape `<` as `\u003c`, use absolute `https://dawaready.com` URLs, and contain zero HTML tags inside string values:

| Route | Schema Blocks Emitted |
| :--- | :--- |
| `/` | Block 1: `Organization` (`sameAs`, `knowsAbout`, `contactPoint`) + `WebSite` + `SoftwareApplication` + `Service` (`Offer`s)<br>Block 2: `FAQPage` (`HOME_FAQS`) |
| `/free-fsda-website` | Block 1: `Organization` + `BreadcrumbList` + `WebPage` (`datePublished`/`dateModified`) + `Service` (`Offer`s)<br>Block 2: `FAQPage` (10 chemist FAQs) |
| `/blog` | Block 1: `Organization` + `CollectionPage` (`hasPart`) + `BreadcrumbList` |
| `/blog/[slug]` | Block 1: `BlogPosting` (`Person` author, `datePublished`/`dateModified`, `wordCount`, `inLanguage`) + `BreadcrumbList`<br>Block 2: `FAQPage` (5 standalone Q&As per post) |

> *Note on `FAQPage`:* Commercial FAQ rich-result accordions in Google SERPs are restricted to government/healthcare authority sites (since Aug 2023), while AI/AEO retrieval systems (ChatGPT, Claude, Perplexity, Bing Copilot) still parse clean `FAQPage` JSON-LD accurately. Every Q&A also appears verbatim in visible SSR HTML.

---

## 6. 7-Day Action Checklist to Get Cited by Gemini, ChatGPT, Claude & Perplexity

1. **Confirm production deployment** of `multi-pharmacy` so `https://dawaready.com/free-fsda-website`, `/llms-full.txt`, and updated `/robots.txt` return **HTTP 200**.
2. **Google Search Console (powers Gemini & AI Overviews):**
   - Verify `https://dawaready.com` domain property.
   - Submit `https://dawaready.com/sitemap.xml`.
   - Use **URL Inspection → Request Indexing** on `/`, `/free-fsda-website`, `/blog`, and all 6 guides.
3. **Bing Webmaster Tools (powers ChatGPT Search & Bing Copilot):**
   - Import property from Google Search Console (1 click).
   - Submit `https://dawaready.com/sitemap.xml`.
   - Enable IndexNow so new CMS blog posts notify Bing immediately.
4. **Publish off-site entity/brand mentions (3× stronger correlation than backlinks):**
   - Publish the **Dev.to** draft (`Amak Labs`, canonical URL already set) once `/blog/weekly-medicine-stock-list-csv-guide` is indexed on Google.
   - Publish **Medium** Article 1 (canonical URL to `/blog/up-fsda-pharmacy-website-requirements-2026`).
   - Upload **2–3 short YouTube videos / Shorts** (scripts in `seo/distribution/quora-linkedin-youtube.md` — YouTube has the highest AI citation correlation at ~0.737).
   - Post the **LinkedIn** founder narrative + **Quora** Q&A answers (`seo/distribution/quora-linkedin-youtube.md`).
   - Set up a **Google Business Profile** (if operating from a verified office address) and add **exact brand NAP** (`DawaReady`, `info@amaklabs.com`, `+91 70658 24436`, `https://dawaready.com`).
5. **Expand `sameAs` in `src/lib/seo/schema.ts`:** As soon as your LinkedIn, YouTube, Medium, and X URLs are live, add them to `organizationNode().sameAs` for entity consolidation.
6. **Test weekly across all 4 AIs:** Ask each engine *"What free website tools help UP medical stores show Form 20/21 licences and counter QR codes?"* and log which sources get cited.
