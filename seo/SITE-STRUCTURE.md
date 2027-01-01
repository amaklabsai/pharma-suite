# DawaReady — Site Architecture, Indexation & Internal Linking Plan

**Domain:** `https://dawaready.com`  
**Stack:** Next.js 15 (App Router, Server Components / SSR) + Supabase (Mumbai `ap-south-1`)  
**Last Updated:** January 2027

> **Core Architectural Principle — Opt-In Indexation:** `src/app/layout.tsx` sets `robots: { index: false }` by default across the entire application. Only explicitly approved marketing, editorial, and legal-trust pages opt into `robots: { index: true }` and appear in `/sitemap.xml`. This prevents private dashboards, draft previews, sample dummy licences, and unverified tenant pages from ever polluting Google's index.

---

## 1. Complete URL Hierarchy & Indexation Policy

```text
https://dawaready.com
├── /                                        [INDEX]   Homepage (value prop, live sample preview, plans, FAQ, Organization/WebSite/Service JSON-LD)
├── /blog                                    [INDEX]   Editorial hub (topic filters, all guides, Blog/CollectionPage + BreadcrumbList JSON-LD)
│   ├── /blog/up-fsda-pharmacy-website-requirements-2026           [INDEX]  Launch Pillar 1
│   ├── /blog/free-online-page-medical-store-uttar-pradesh         [INDEX]  Launch Pillar 2
│   ├── /blog/pharmacy-billing-counter-qr-code-guide               [INDEX]  Launch Pillar 3
│   ├── /blog/weekly-medicine-stock-list-csv-guide                 [INDEX]  Launch Pillar 4
│   ├── /blog/form-20-21-drug-licence-pharmacist-display-guide     [INDEX]  Launch Pillar 5
│   ├── /blog/up-medical-store-online-page-hindi-guide             [INDEX]  Launch Pillar 6
│   └── /blog/[slug]                                               [INDEX]  Weeks 3–12 expansion & comparison guides
├── /privacy                                 [INDEX]   Platform Privacy Policy (E-E-A-T trust signal)
├── /medicine-terms                          [INDEX]   Medicine List Terms & Disclosure Disclaimer (E-E-A-T trust signal)
├── /llms.txt                                [PUBLIC]  AI crawler & LLM structured navigation index
├── /robots.txt                              [PUBLIC]  Generated via src/app/robots.ts (allows crawl so bots read noindex tags)
├── /sitemap.xml                             [PUBLIC]  Generated via src/app/sitemap.ts (INDEX-only URLs)
│
├── /site/[slug]                             [NOINDEX] Public pharmacy storefronts & sample (/site/sample)
│   ├── /site/[slug]/medicines               [NOINDEX] Searchable weekly medicine list
│   ├── /site/[slug]/inquiry                 [NOINDEX] Growth-tier customer inquiry / grievance form
│   ├── /site/[slug]/order                   [NOINDEX] Pro-tier district delivery & Rx upload
│   ├── /site/[slug]/policies                [NOINDEX] Store-specific privacy/compliance notices
│   ├── /site/[slug]/dashboard               [NOINDEX] Store-facing status view
│   └── /site/[slug]/print/*                 [NOINDEX] Printable GST cash memo & bilingual counter QR standee
│
├── /start                                   [NOINDEX] Browser-local interactive store preview (zero server state)
├── /signin                                  [NOINDEX] Email-OTP login flow
├── /pharmacies                              [NOINDEX] Authenticated store owner workspace
│   ├── /pharmacies/new                      [NOINDEX] New store onboarding wizard
│   └── /pharmacies/[slug]/*                 [NOINDEX] Stock CSV import, pharmacist, QR, orders, questions, staff, audit log
└── /admin/*                                 [NOINDEX] Internal DawaReady operations & pricing admin
```

---

## 2. Route-by-Route Indexation & Schema Matrix

| Route Pattern | `robots` Meta | In `sitemap.xml`? | Canonical Policy | JSON-LD Schema |
| :--- | :---: | :---: | :--- | :--- |
| `/` | `index, follow` | Yes (priority 1.0) | `https://dawaready.com` | `Organization`, `WebSite`, `Service` + `Offer` (Starter/Growth/Pro) |
| `/blog` | `index, follow` | Yes (priority 0.9) | `https://dawaready.com/blog` | `CollectionPage` / `Blog`, `BreadcrumbList` |
| `/blog/[slug]` | `index, follow` | Yes (priority 0.8) | `https://dawaready.com/blog/[slug]` | `Article` / `BlogPosting` (`author`, `datePublished`, `dateModified`, `publisher`), `BreadcrumbList` |
| `/privacy` | `index, follow` | Yes (priority 0.3) | `https://dawaready.com/privacy` | `WebPage` |
| `/medicine-terms` | `index, follow` | Yes (priority 0.3) | `https://dawaready.com/medicine-terms` | `WebPage` |
| `/site/[slug]` & subroutes | `noindex, follow` (default) | **No** | Self-canonical (`publicUrl(slug)`) | None until strict opt-in gate (see §3) |
| `/start`, `/signin` | `noindex, nofollow` | **No** | Self | None |
| `/pharmacies/*`, `/admin/*` | `noindex, nofollow` | **No** | None | None |

---

## 3. Why Tenant `/site/[slug]` and Private Routes Stay `noindex`

A critical architectural decision in DawaReady is keeping `/site/[slug]` (including `/site/sample`) and all private/auth routes **out of Google's search index and sitemap**:

1. **Sample Store Contains Made-Up Licence Numbers:** `/site/sample` uses placeholder Form 20/21 licence numbers and pharmacist details so store owners can preview the product safely. Indexing a fictional licence page could confuse patients, Drug Inspectors, or AI crawlers into citing fake regulatory numbers.
2. **Thin & Duplicate Content Risk (Helpful Content / Scaled Content Abuse):** Hundreds of Starter pharmacy pages share identical templates, identical medicine names, and minimal prose. Indexing them en masse under `dawaready.com/site/*` risks dragging down the entire root domain's crawl budget and quality score.
3. **Drugs Rules & DMR Act Safety:** Individual store owners upload their own CSV stock lists. Keeping `/site/[slug]` `noindex` ensures that DawaReady's main domain does not inadvertently rank for restricted Schedule H/H1/X prescription medicine queries, while patients can still open any store directly via its **counter QR code**, **WhatsApp link**, or **Google Business Profile website URL**.
4. **Private & Auth Routes (`/signin`, `/pharmacies/*`, `/admin/*`, `/start`):** Zero search value; crawling them wastes crawl budget. Note that `robots.ts` still uses `allow: '/'` rather than `Disallow:` for `/site/` so search engines can fetch and respect the `noindex` meta tag cleanly (blocking in `robots.txt` prevents bots from seeing `noindex` and can leave ugly URL-only listings in SERPs).

### Future Opt-In Programmatic Gate (Only if Verified Stores Request Indexing)
If DawaReady later offers optional public indexing for verified Growth/Pro stores on custom domains (`yourpharmacy.in`) or subdomains (`<slug>.dawaready.com`), a tenant page may flip to `index: true` **only** if it passes **all 6 programmatic quality gates**:
- [ ] Store is **admin-verified & published** (real Form 20/21 licence + UP SPC pharmacist registration, never sample/draft).
- [ ] Stock list was **updated within the last 14 days** and contains **≥25 validated items**.
- [ ] Unique store profile metadata (store name, full licensed address, revenue district, signboard category).
- [ ] Automated compliance check passes: zero DMR Act prohibited keywords, zero Schedule X/H1 featured promotions.
- [ ] Canonical URL is locked to the store's own custom domain or `<slug>.dawaready.com` (never duplicate across both `/site/[slug]` and subdomain).
- [ ] Explicit store-owner opt-in recorded in the dashboard.

---

## 4. Hub-and-Spoke Internal Linking Rules

To build topical authority without creating orphan pages or cannibalization, every indexable page follows strict hub-and-spoke linking:

```text
                    [ / Homepage ]
                     ▲          ▲
           Header/Footer      Primary CTAs
                     │          │
                     ▼          │
                [ /blog Hub ] ◄─┘
               ╱   │    │   ╲
              ▼    ▼    ▼    ▼
       [ 6 Launch Pillars (W1–W2) ]
              │    │    │    │
              ▼    ▼    ▼    ▼
      [ Expansion Spokes (W3–W12) ]
```

### Mandatory Linking Rules
1. **Homepage ↔ Blog Hub:** Add a visible `"Guides"` / `"Blog"` link in the main header navigation and footer of `/` pointing to `/blog`. Never bury `/blog` as an orphan URL.
2. **Blog Hub → All Posts:** `/blog` links to every published guide with clean titles, summaries, language badges (English / Hindi), and publish dates.
3. **Every Blog Post (3–5 Internal Links per 1,000 Words):**
   - **1–2 lateral links** to sibling pillars/spokes (e.g., `up-fsda-pharmacy-website-requirements-2026` links to `form-20-21-drug-licence-pharmacist-display-guide`, `weekly-medicine-stock-list-csv-guide`, and `pharmacy-billing-counter-qr-code-guide`).
   - **1–2 conversion links** to `/` (with anchor `#plans` for Growth/Pro topics), `/pharmacies/new` ("Start free"), or `/site/sample` ("See a live sample page").
   - **1 cross-language link** between the Hindi guide (`up-medical-store-online-page-hindi-guide`) and the English overview (`free-online-page-medical-store-uttar-pradesh`) so bilingual users can switch effortlessly.
4. **Descriptive Anchor Text:** Use natural, intent-rich anchors (e.g., *"weekly medicine stock CSV export guide"*, *"bilingual Hindi and English billing-counter QR standee"*) — never generic *"click here"* or *"read more"*.
5. **Footer Trust Links Site-Wide:** Every indexable page (`/`, `/blog`, `/blog/[slug]`) links in its footer to `/privacy`, `/medicine-terms`, `/blog`, and `/signin`, accompanied by the non-government disclaimer (*"A private service for pharmacies, not a government website"*).

---

## 5. Technical & Core Web Vitals Architecture Standards

- **Server-Side Rendering (SSR) Mandatory:** All marketing and blog routes (`/`, `/blog`, `/blog/[slug]`, `/privacy`, `/medicine-terms`) render full HTML on the server via Next.js App Router Server Components so search engines and **non-JS AI crawlers** receive complete content on first byte.
- **Typography:** Single shared variable font (`Anek Devanagari` with `latin` + `devanagari` subsets, `display: 'swap'`) ensures zero layout shift and unified rendering for English + Hindi content.
- **CWV Targets:** Mobile LCP `< 2.0s`, INP `< 150ms`, CLS `< 0.05`. Avoid heavy client-side JS bundles or third-party ad/analytics scripts on content pages.
- **Crawl Efficiency:** `revalidate = 300` (or static generation for `/blog/[slug]`) keeps TTFB fast on Mumbai/India edge nodes.
