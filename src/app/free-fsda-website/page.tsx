import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle, Plus } from '@phosphor-icons/react/dist/ssr';
import { getPublishedPosts } from '@/lib/blog/store';
import { BUSINESS, askHref } from '@/lib/business';
import { TIER_LABELS, formatINR } from '@/lib/compliance';
import { SAMPLE_SLUG } from '@/lib/data/adapter';
import { telHref } from '@/lib/labels';
import { getPrices } from '@/lib/prices';
import { faqPageSchema, freeFsdaPageSchema, safeJsonLd } from '@/lib/seo/schema';

export const revalidate = 300;

const PAGE_URL = `${BUSINESS.url}/free-fsda-website`;
const DESCRIPTION =
  'Set up your UP pharmacy’s Form 20/21 licence, pharmacist & weekly CSV stock page with a bilingual counter QR. Starter plan is ₹0 — start free today.';

export const metadata: Metadata = {
  title: 'Free FSDA website and counter QR for UP pharmacies',
  description: DESCRIPTION,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: BUSINESS.name,
    locale: 'en_IN',
    title: 'UP Pharmacy Disclosure Page & Bilingual Counter QR — Free Starter',
    description:
      'What UP medical stores should verify with their District Drug Inspector, plus how to publish a tracker-free disclosure page and printable QR standee.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UP Pharmacy Disclosure Page & Bilingual Counter QR — Free Starter',
    description:
      'Honest UP FSDA disclosure checklist, comparison vs. agencies & marketplaces, and a free ₹0 Starter page with weekly CSV stock.',
  },
};

const DISCLOSURE_ITEMS = [
  {
    title: 'Accurate store identity & signboard category',
    body: 'Match your page title to your physical signboard and licence class — “Pharmacy”, “Chemists and Druggists”, or “Drugstore”. Retail pages never use wholesale Form 20B/21B/20G licences.',
  },
  {
    title: 'Form 20 / Form 21 drug licence & premises',
    body: 'Display valid retail Form 20 (general) and Form 21 (Schedule C/C1) numbers (plus Form 20F where Schedule X applies), legal licence holder name, licensing authority, and premises address under Rule 62.',
  },
  {
    title: 'Registered pharmacist (non-promotional)',
    body: 'Show the appointed pharmacist’s full name, UP State Pharmacy Council registration number, and a plain identification photo — with no cure claims, endorsements, or promotional taglines (PPR 2015 Reg. 12.1).',
  },
  {
    title: 'Weekly-updated medicine stock list',
    body: 'Publish a searchable list of medicines with a visible last-checked date, refreshed at least every 7 days via CSV export from Marg, Vyapar, Busy, Excel, or manual entry.',
  },
  {
    title: 'Printable bilingual billing-counter QR sign',
    body: 'Download an A4 Hindi + English counter standee pointing to your store’s permanent URL so walk-in customers can scan and verify details on any phone without installing an app.',
  },
  {
    title: 'Optional hospital columns & safety helplines',
    body: 'Toggle Manufacturer, Brand, Generic, PTR, and PTC columns if you operate a hospital or in-patient pharmacy. Includes PvPI ADR toll-free 1800-180-3024 and MANAS narcotics helpline 1933.',
  },
];

const NOT_REQUIRED = [
  'No online payment gateway or checkout cart required on a disclosure-only page.',
  'No ₹15,000–₹40,000 custom agency build or developer retainer just to host weekly stock.',
  'No third-party ad pixels, pop-up lead forms, or behavioural trackers on the Starter tier.',
  'No marketplace order commission, forced delivery tie-ins, or shared seller branding.',
];

const STEPS = [
  {
    step: '01',
    title: 'Sign in with an email code',
    body: 'Create your account in under a minute using a one-time email code — no password to forget and no credit card needed.',
  },
  {
    step: '02',
    title: 'Add licence, pharmacist & weekly CSV',
    body: 'Copy Form 20/21 details from your physical licence (blank fields show “Not provided”, never invented) and upload your billing software’s CSV export for row-by-row checking.',
  },
  {
    step: '03',
    title: 'Print your bilingual counter QR',
    body: 'Once your licence details are reviewed before first launch, download the Hindi + English A4 standee and place it beside your billing counter.',
  },
];

const PRIVACY_ROWS = [
  ['Form 20/21 licence, holder & premises', 'Shown publicly', 'Required disclosure details entered by the store'],
  ['Registered pharmacist name, SPC no. & plain ID photo', 'Shown publicly', 'Factual identification only (PPR 2015 Reg. 12.1)'],
  ['Weekly medicine stock list & last-checked date', 'Shown publicly', 'Searchable by customers on mobile via counter QR'],
  ['Hospital PTR / PTC & generic columns', 'Optional / Toggleable', 'Enable only if applicable (confirm with your DDI)'],
  ['Owner login email & staff accounts', 'Private', 'Used only for store dashboard access in Mumbai DB'],
  ['Third-party ad pixels & visitor trackers (Starter)', 'None (0)', 'Starter disclosure page stays completely tracker-free'],
  ['Optional customer inquiries (Growth) & Rx orders (Pro)', 'Private to store', 'Deleted after 1 year (inquiries) / retained 5 years (Rx records)'],
];

const COMPARE_ROWS = [
  ['Upfront setup cost', '₹0 (Starter free)', '₹15,000–₹40,000+', 'Usually free with onboarding'],
  ['Weekly stock updates', 'Row-checked CSV in minutes', 'Often paid developer ticket', 'Tied to marketplace catalogue'],
  ['Order commission', '0% (no checkout on page)', '0% (manual upkeep)', 'Marketplace commission applies'],
  ['Bilingual Hindi + English QR standee', 'Built-in printable A4 sign', 'Extra design charge', 'Usually routes to app install'],
  ['DMR Act / discount wording checks', 'Built-in entry checks', 'Rarely enforced by agencies', 'Platform-controlled'],
  ['Permanent QR URL contract', 'Yes (/site/[slug])', 'Breaks on redesigns', 'Platform controls listing'],
  ['Data trackers on disclosure page', 'Zero on Starter tier', 'Often GA/Meta pixels added', 'Full marketplace tracking'],
];

const FAQS: [string, string][] = [
  [
    'Is DawaReady approved by or affiliated with UP FSDA?',
    'No. DawaReady is a private software service built for pharmacies in Uttar Pradesh, not affiliated with or approved by the UP FSDA or any government body. No software can guarantee inspection outcomes; confirm exact local expectations with your District Drug Inspector.',
  ],
  [
    'Is the Starter disclosure page really free?',
    'Yes. The Starter plan is ₹0 and covers your Form 20/21 licence display, registered pharmacist details, searchable weekly CSV stock list with last-checked timestamp, update audit log, separate staff sign-ins, and printable Hindi + English counter QR standee.',
  ],
  [
    'Do I have to upload stock from a specific billing software?',
    'No. Any CSV file works — including exports from Marg ERP, Vyapar, Busy, or Excel saved as CSV (UTF-8). Every row is checked before saving so you can fix missing prices, formatting glitches, or flagged wording prior to publishing.',
  ],
  [
    'Can customers pay online on my DawaReady page?',
    'No. DawaReady does not collect online payments from patients. Even on optional paid Growth or Pro plans, the store confirms payment and delivery directly with the customer.',
  ],
  [
    'What kind of pharmacist photo should we upload?',
    'Upload a plain, clear identification photo only. Under Pharmacy Practice Regulations 2015 (Reg. 12.1), pharmacist disclosures must stay factual and non-promotional — avoid cure boasts, testimonials, or marketing banners.',
  ],
  [
    'Does this support hospital and in-patient pharmacies (PTR/PTC)?',
    'Yes. Hospital pharmacy columns — Manufacturer, Brand name, Generic name, PTR (Price to Retailer), and PTC (Price to Consumer) — can be toggled on inside your store settings. Confirm with your District Drug Inspector whether PTR/PTC applies to your premises.',
  ],
  [
    'Where is our store and customer data stored?',
    'Data is stored in a database hosted in Mumbai, India (ap-south-1). Starter disclosure pages include zero third-party ad trackers. Optional Growth inquiries are deleted after one year, and Pro prescription records are retained for five years per statutory rules.',
  ],
  [
    'What happens if we try a paid plan and stop later?',
    'You can move back to the free Starter plan and keep your disclosure page and counter QR live. Otherwise, the page stays visible for 30 days without edits, and paid intake forms close on the day the paid plan ends.',
  ],
  [
    'Do customers need to install an app to scan the counter QR?',
    'No. Scanning the QR code opens your store’s page directly in their phone browser — in Hindi or English — with no app download or login required.',
  ],
  [
    'Can we ask for help setting up our first page?',
    'Yes. Message us on WhatsApp or call us if you get stuck exporting your first CSV or copying licence details. We can walk you through the setup step by step.',
  ],
];

const linkStyle = 'rounded-[10px] px-3 py-2.5 font-medium text-white/90 transition-colors hover:text-white';

export default async function FreeFsdaWebsitePage() {
  const [prices, posts] = await Promise.all([getPrices(), getPublishedPosts()]);
  const ask = askHref('Hello, I want to set up a free FSDA disclosure page and counter QR for my UP pharmacy.');
  const { name, whatsapp, phone, email } = BUSINESS;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(freeFsdaPageSchema(prices)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(faqPageSchema(PAGE_URL, FAQS.map(([question, answer]) => ({ question, answer })))),
        }}
      />

      <header className="relative z-20 bg-blue text-white">
        <div className="wrap flex min-h-16 items-center gap-1">
          <Link href="/" className="mr-auto min-w-0 truncate py-3 text-[1.1875rem] font-bold tracking-[-0.015em]">
            {name}
          </Link>
          <nav aria-label="Main" className="-mr-3 flex items-center">
            <Link href="/blog" className={linkStyle}>
              Guides
            </Link>
            <Link href="/pricing" className={`${linkStyle} hidden sm:block`}>
              Prices
            </Link>
            <Link href="/signin" className={linkStyle}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="-mt-px bg-blue pb-16 pt-8 text-white sm:pb-20 sm:pt-12">
          <div className="wrap max-w-[780px]">
            <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/80">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-white hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-white">Free FSDA website</li>
              </ol>
            </nav>
            <h1 className="hero-title">Free FSDA disclosure website and counter QR for UP pharmacies</h1>
            <p className="mt-5 max-w-[36em] text-lg leading-relaxed text-white/90 sm:text-xl">
              Show your medical store’s Form 20/21 drug licence, registered pharmacist, and weekly CSV stock list online — plus a printable Hindi and English counter QR sign. Free Starter plan, zero ad trackers, no developer required.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                Start free
              </Link>
              <Link href={`/site/${SAMPLE_SLUG}`} className="btn bg-white/12 text-white hover:bg-white/20">
                See a sample page
              </Link>
              {ask && whatsapp && (
                <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                  Ask on WhatsApp
                </a>
              )}
            </div>
            <p className="mt-5 text-sm text-white/80">
              Private software service for Uttar Pradesh pharmacies — not affiliated with or approved by UP FSDA or any government body.
            </p>
            <p className="mt-2 text-xs text-white/75">
              Last updated: <time dateTime="2027-01-02">2 Jan 2027</time> · DawaReady Editorial Team
            </p>
          </div>
        </section>

        {/* Direct-answer GEO block */}
        <section className="bg-tint py-14 sm:py-18">
          <div className="wrap max-w-[820px]">
            <h2 className="title">What is the UP FSDA pharmacy website directive?</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink">
              The UP FSDA pharmacy website directive — cited in news reports as circular <strong>FSDA/OC/2026-27/3208</strong> (and <strong>FSDA/26-27/838</strong>), reported effective 1 November 2026 — is described as asking retail medical stores and hospital pharmacies in Uttar Pradesh to publish key transparency details online and make them scannable at the billing counter via a QR code. Reported disclosures include Form 20 and Form 21 drug licence numbers, licence holder and premises address, appointed registered pharmacist details with a plain identification photo, and a weekly-updated medicine stock list showing a last-updated date. <strong>Important verification note:</strong> the signed circular PDF is not publicly posted on <code>fsdaup.gov.in</code>, so every store owner should confirm exact requirements with their District Drug Inspector before paying for any vendor service.
            </p>
          </div>
        </section>

        {/* Every disclosure item */}
        <section className="wrap py-16 sm:py-20">
          <h2 className="title">Every disclosure item, on one page</h2>
          <p className="mt-3 max-w-[60ch] text-lg text-muted">
            Built around corroborated UP reporting and applicable central Drugs Rules, without bloated marketing widgets.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DISCLOSURE_ITEMS.map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-white p-6">
                <CheckCircle size={22} weight="fill" className="text-blue" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* What the order does not ask for */}
        <section className="bg-tint py-14 sm:py-16">
          <div className="wrap max-w-[820px]">
            <h2 className="title">What the directive does not ask for</h2>
            <p className="mt-3 text-muted">
              Many local stores are quoted ₹25,000+ for e-commerce features they don’t need. For a disclosure-only presence:
            </p>
            <ul className="mt-6 space-y-3">
              {NOT_REQUIRED.map((line) => (
                <li key={line} className="flex items-start gap-3 text-ink">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Live in 3 steps */}
        <section className="wrap py-16 sm:py-20">
          <h2 className="title">Live in three straightforward steps</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.step} className="border-t-2 border-blue pt-5">
                <p className="font-mono text-sm font-semibold text-blue">{s.step}</p>
                <h3 className="mt-2 text-xl font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* What customers see vs private */}
        <section className="bg-tint py-16 sm:py-20">
          <div className="wrap">
            <h2 className="title">What customers see, and what stays private</h2>
            <p className="mt-3 max-w-[60ch] text-muted">
              Minimum data exposure keeps solo chemists safer under SPDI Rules and the DPDP Act/Rules (Phase 3 effective 13 May 2027).
            </p>
            <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-white">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-tint/60">
                    <th className="px-4 py-3 font-semibold text-ink">Information</th>
                    <th className="px-4 py-3 font-semibold text-ink">Visibility</th>
                    <th className="px-4 py-3 font-semibold text-ink">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {PRIVACY_ROWS.map(([info, vis, note]) => (
                    <tr key={info} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 font-medium text-ink">{info}</td>
                      <td className="px-4 py-3 text-muted">{vis}</td>
                      <td className="px-4 py-3 text-muted">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Comparison table */}
        <section className="wrap py-16 sm:py-20">
          <h2 className="title">DawaReady vs. paid agency vs. delivery marketplace</h2>
          <p className="mt-3 max-w-[62ch] text-muted">
            Compare your options before signing an annual agency retainer or giving away marketplace margins.
          </p>
          <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-tint/60">
                  <th className="px-4 py-3 font-semibold text-ink">Factor</th>
                  <th className="px-4 py-3 font-semibold text-blue">DawaReady (Starter)</th>
                  <th className="px-4 py-3 font-semibold text-ink">Generic web agency</th>
                  <th className="px-4 py-3 font-semibold text-ink">Order marketplace</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(([factor, dr, agency, mkt]) => (
                  <tr key={factor} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 font-medium text-ink">{factor}</td>
                    <td className="px-4 py-3 font-medium text-ink">{dr}</td>
                    <td className="px-4 py-3 text-muted">{agency}</td>
                    <td className="px-4 py-3 text-muted">{mkt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="bg-tint py-16 sm:py-20">
          <div className="wrap">
            <h2 className="title">Free to start. Upgrade only if you need intake or orders.</h2>
            <p className="mt-3 max-w-[60ch] text-muted">
              Every plan runs on your store’s permanent URL with zero online payment checkout on the page.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border-2 border-blue bg-white p-6">
                <p className="text-sm font-semibold text-blue">Recommended baseline</p>
                <h3 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.starter.name}</h3>
                <p className="mt-2 text-3xl font-bold text-ink">₹0</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Form 20/21 licence bar, registered pharmacist disclosure, weekly CSV stock list, update audit log, bilingual Hindi + English counter QR standee, and zero ad trackers.
                </p>
                <Link href="/pharmacies/new" className="btn btn-primary mt-6 w-full justify-center">
                  Start free
                </Link>
              </div>
              <div className="rounded-xl border border-line bg-white p-6">
                <p className="text-sm font-semibold text-muted">Optional add-on</p>
                <h3 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.growth.name}</h3>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {formatINR(prices.growthMonth)}
                  <span className="text-base font-normal text-muted">/mo</span>
                </p>
                <p className="text-sm text-muted">or {formatINR(prices.growthYear)}/year</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Everything in Starter plus customer availability/callback inquiries with bilingual Hindi + English DPDP consent notice and Grievance Officer settings.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-white p-6">
                <p className="text-sm font-semibold text-muted">Optional add-on</p>
                <h3 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.pro.name}</h3>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {formatINR(prices.proMonth)}
                  <span className="text-base font-normal text-muted">/mo</span>
                </p>
                <p className="text-sm text-muted">or {formatINR(prices.proYear)}/year</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Everything in Growth plus same-district prescription-verified delivery requests, Schedule H1/X/NDPS blocks, and 5-year prescription record retention.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Hindi Summary Section */}
        <section lang="hi" className="wrap py-16 sm:py-20">
          <div className="max-w-[820px] rounded-2xl border border-line bg-white p-7 sm:p-10">
            <h2 className="title">हिंदी में: यूपी मेडिकल स्टोर के लिए मुफ़्त वेबसाइट और काउंटर QR</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink">
              उत्तर प्रदेश के रिटेल मेडिकल स्टोर और हॉस्पिटल फ़ार्मेसी के लिए DawaReady का <strong>स्टार्टर प्लान बिल्कुल मुफ़्त (₹0)</strong> है। समाचार रिपोर्टों के अनुसार यूपी FSDA के निर्देश (<code>FSDA/OC/2026-27/3208</code>) में ऑनलाइन लाइसेंस और साप्ताहिक स्टॉक दिखाने की बात कही गई है — हालाँकि हस्ताक्षरित PDF परिपत्र <code>fsdaup.gov.in</code> पर सार्वजनिक रूप से उपलब्ध नहीं है, इसलिए कृपया अपने <strong>ज़िला ड्रग इंस्पेक्टर</strong> से सटीक नियम अवश्य जांच लें।
            </p>
            <ul className="mt-5 space-y-2.5 text-ink">
              <li>✅ वैध Form 20 और Form 21 ड्रग लाइसेंस नंबर, धारक का नाम व पता</li>
              <li>✅ रजिस्टर्ड फ़ार्मासिस्ट का नाम, UP SPC रजिस्ट्रेशन नंबर और साधारण फोटो</li>
              <li>✅ Marg / Vyapar / Busy / Excel से साप्ताहिक CSV दवा स्टॉक लिस्ट</li>
              <li>✅ काउंटर पर लगाने के लिए प्रिंट करने लायक हिंदी + अंग्रेज़ी QR साइन</li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/pharmacies/new" className="btn btn-primary">
                मुफ़्त में शुरू करें
              </Link>
              {ask && whatsapp && (
                <a href={ask} className="btn btn-soft">
                  WhatsApp पर मदद लें
                </a>
              )}
            </div>
            <p className="mt-4 text-xs text-muted">
              नोट: DawaReady एक निजी सॉफ्टवेयर सेवा है, UP FSDA या किसी सरकारी विभाग से संबद्ध नहीं है।
            </p>
          </div>
        </section>

        {/* FAQs */}
        <section className="bg-tint py-16 sm:py-20">
          <div className="wrap max-w-[820px]">
            <h2 className="title">What chemists ask us</h2>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {FAQS.map(([q, a]) => (
                <details key={q} className="group">
                  <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
                    {q}
                    <Plus size={20} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="max-w-[65ch] pb-6 leading-relaxed text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Related Guides */}
        <section className="wrap py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="title">Helpful guides for UP pharmacies</h2>
              <p className="mt-2 text-muted">Step-by-step checklists in English and Hindi.</p>
            </div>
            <Link href="/blog" className="link inline-flex items-center gap-1.5 font-medium">
              All guides
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.slice(0, 6).map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="flex flex-col rounded-xl border border-line bg-white p-5 transition-colors hover:border-blue"
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-blue">
                  {post.lang === 'hi' ? 'हिन्दी' : 'English'} · {post.category}
                </span>
                <h3 className="mt-2 font-semibold text-ink">{post.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{post.metaDescription}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-blue py-16 text-white sm:py-20">
          <div className="wrap grid items-end gap-x-20 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
            <div>
              <h2 className="display">Get your pharmacy’s free page today</h2>
              <p className="mt-4 max-w-[34em] text-lg text-white/90">
                Start with your drug licence details and a CSV stock file. Need help exporting from Marg, Vyapar, or Busy? Message us on WhatsApp.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                  Start free
                </Link>
                {ask && whatsapp && (
                  <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                    Ask us on WhatsApp
                  </a>
                )}
              </div>
            </div>
            <dl className="space-y-3 text-lg">
              {phone && (
                <div>
                  <dt className="text-white/80">Call / WhatsApp</dt>
                  <dd>
                    <a href={telHref(phone)} className="font-semibold underline underline-offset-4">
                      {phone}
                    </a>
                  </dd>
                </div>
              )}
              {email && (
                <div>
                  <dt className="text-white/80">Email</dt>
                  <dd className="[overflow-wrap:anywhere]">
                    <a href={`mailto:${email}`} className="font-semibold underline underline-offset-4">
                      {email}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </section>
      </main>

      <footer className="py-10">
        <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-muted">
          <p className="max-w-[60ch]">
            {name}. A private service for pharmacies, not a government website. Always confirm local regulatory expectations with your District Drug Inspector.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="font-medium text-ink hover:underline">
              Home
            </Link>
            <Link href="/pricing" className="font-medium text-ink hover:underline">
              Pricing
            </Link>
            <Link href="/blog" className="font-medium text-ink hover:underline">
              Guides
            </Link>
            <Link href="/privacy" className="font-medium text-ink hover:underline">
              Privacy
            </Link>
            <Link href="/medicine-terms" className="font-medium text-ink hover:underline">
              Medicine list terms
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
