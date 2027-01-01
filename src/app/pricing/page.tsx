import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle, Plus } from '@phosphor-icons/react/dist/ssr';
import { BUSINESS, askHref } from '@/lib/business';
import { TIER_LABELS, formatINR } from '@/lib/compliance';
import { SAMPLE_SLUG } from '@/lib/data/adapter';
import { telHref } from '@/lib/labels';
import { getPrices } from '@/lib/prices';
import { faqPageSchema, pricingPageSchema, safeJsonLd } from '@/lib/seo/schema';

export const revalidate = 300;

const PAGE_URL = `${BUSINESS.url}/pricing`;
const DESCRIPTION =
  'DawaReady Starter is ₹0 forever for UP pharmacy disclosures & counter QR. Keep Marg/Vyapar/Busy. Compare Starter, Growth & Pro limits.';

export const metadata: Metadata = {
  title: { absolute: 'DawaReady Pricing — ₹0 UP Pharmacy Website & Plans' },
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
    title: '₹0 Forever Compliance Page + Clear Upgrade Pricing | DawaReady',
    description:
      'Keep your existing billing software. See exact Starter, Growth & Pro limits, multi-store discounts, and what stays free for UP pharmacies.',
    images: [{ url: '/share.png', width: 1200, height: 630, alt: 'DawaReady pricing for Uttar Pradesh pharmacies' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '₹0 Forever Compliance Page + Clear Upgrade Pricing | DawaReady',
    description:
      'Exact pricing, free-tier limits, and zero-ERP-migration comparison for retail and hospital pharmacies in Uttar Pradesh.',
  },
};

const EXACT_LIMITS = [
  ['Starter duration & price', '₹0 forever (no 30-day expiry)', 'Keep your disclosure page and counter QR live without paying'],
  ['Medicine stock list capacity', 'Full weekly CSV export', 'Import from Marg, Vyapar, Busy, or Excel saved as CSV UTF-8'],
  ['Free pharmacies per email', 'Up to 3 licensed stores', 'Create and manage up to 3 pharmacies under one email OTP sign-in'],
  ['Third-party ad trackers (Starter)', '0 (none)', 'Starter disclosure pages carry zero analytics pixels or popups'],
  ['Online checkout / commission', 'None / 0%', 'Stores confirm payment and delivery directly with customers'],
  ['Counter QR URL contract', 'Permanent /site/[slug]', 'Laminated bilingual A4 Hindi + English standees never break'],
  ['Data hosting location', 'Mumbai, India (ap-south-1)', 'Database and audit logs stay in India'],
  ['Data retention', '1 yr inquiries · 5 yrs Rx', 'Growth inquiries deleted after 1 year; Pro prescriptions kept 5 years'],
];

const CATEGORY_COMPARE = [
  ['Compliance website price', '₹0 forever (Starter)', 'Paid monthly subscription', '₹15,000–₹40,000+ upfront'],
  ['Existing billing software', 'Keep Marg, Vyapar, or Busy', 'Often requires switching ERP', 'Separate manual updates'],
  ['Weekly CSV stock updates', 'Built-in row-checked import', 'Tied to paid ERP module', 'Often paid developer change'],
  ['Bilingual Hindi + English QR', 'Included printable A4 standee', 'Varies by plan', 'Extra design charge'],
  ['Order commission', '0% (no checkout on page)', 'Varies if orders enabled', '0% (manual upkeep)'],
  ['Starter ad trackers', 'Zero trackers', 'Varies', 'Often GA / Meta pixels added'],
];

const linkStyle = 'rounded-[10px] px-3 py-2.5 font-medium text-white/90 transition-colors hover:text-white';

export default async function PricingPage() {
  const prices = await getPrices();
  const ask = askHref('Hello, I have a question about DawaReady pricing and the free Starter plan.');
  const { name, whatsapp, phone, email } = BUSINESS;

  const faqs: { question: string; answer: string }[] = [
    {
      question: 'Is DawaReady Starter really ₹0 forever?',
      answer:
        'Yes. The Starter disclosure plan costs ₹0 with no trial expiry. It includes your Form 20/21 drug licence display, registered pharmacist details, searchable weekly CSV stock list, update audit log, separate staff sign-ins, and printable Hindi and English counter QR standee.',
    },
    {
      question: 'What are the exact limits on the free Starter plan?',
      answer:
        'One email account can start up to 3 licensed pharmacies free on Starter. There is no forced 30-day cutoff, zero third-party ad trackers on public Starter pages, and row-by-row CSV import for your weekly medicine stock list.',
    },
    {
      question: 'Do I have to replace Marg, Vyapar, or Busy to use DawaReady?',
      answer:
        'No. DawaReady is built so you keep your existing billing software. Export your inventory to CSV (UTF-8) once a week, review the flagged rows in our preview, and publish directly to your store’s permanent URL.',
    },
    {
      question: 'How much do the optional Growth and Pro plans cost?',
      answer: `Growth is ${formatINR(prices.growthMonth)}/month or ${formatINR(prices.growthYear)}/year for DPDP-ready bilingual customer inquiries. Pro is ${formatINR(prices.proMonth)}/month or ${formatINR(prices.proYear)}/year for same-district prescription-verified orders and 5-year prescription record retention.`,
    },
    {
      question: 'Is there a discount if I own more than one pharmacy?',
      answer:
        prices.extraStoreDiscount > 0
          ? `Yes. Each licensed store after the first receives ${prices.extraStoreDiscount}% off paid Growth or Pro plans. Starter remains ₹0 for every store.`
          : 'Starter remains ₹0 for every licensed store. Contact us on WhatsApp for multi-store paid plan arrangements.',
    },
    {
      question: 'What happens if we try Growth or Pro and stop paying later?',
      answer:
        'You can move back to the free Starter plan and keep your disclosure page and counter QR live. Otherwise, the page stays visible for 30 days without edits, and paid inquiry or order forms close on the day the paid plan ends.',
    },
    {
      question: 'Is assisted setup mandatory?',
      answer:
        prices.setupFee > 0
          ? `No. Self-serve setup on Starter is ₹0. If you want one-time hands-on help entering details and formatting your first CSV, optional assisted setup is ${formatINR(prices.setupFee)}.`
          : 'No. Self-serve setup on Starter is ₹0, and assisted setup is currently free.',
    },
    {
      question: 'Does DawaReady charge commission or take online payments?',
      answer:
        'No. DawaReady charges 0% order commission and does not collect online payments from patients. Your pharmacy confirms payment and delivery directly. Note that DawaReady is a private service, not affiliated with UP FSDA or any government body.',
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(pricingPageSchema(prices)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqPageSchema(PAGE_URL, faqs)) }} />

      <header className="relative z-20 bg-blue text-white">
        <div className="wrap flex min-h-16 items-center gap-1">
          <Link href="/" className="mr-auto min-w-0 truncate py-3 text-[1.1875rem] font-bold tracking-[-0.015em]">
            {name}
          </Link>
          <nav aria-label="Main" className="-mr-3 flex items-center">
            <Link href="/free-fsda-website" className={`${linkStyle} hidden md:block`}>
              FSDA website
            </Link>
            <Link href="/blog" className={linkStyle}>
              Guides
            </Link>
            <Link href="/pricing" aria-current="page" className={`${linkStyle} text-white underline decoration-2 underline-offset-8`}>
              Pricing
            </Link>
            <Link href="/signin" className={linkStyle}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="-mt-px bg-blue pb-14 pt-8 text-white sm:pb-20 sm:pt-12">
          <div className="wrap max-w-[820px]">
            <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/80">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-white hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-white">
                  Pricing
                </li>
              </ol>
            </nav>
            <h1 className="hero-title">₹0 forever for compliance disclosures. Keep your existing billing software.</h1>
            <p className="mt-5 max-w-[40em] text-lg leading-relaxed text-white/90 sm:text-xl">
              DawaReady Starter is free with no trial expiry — publish your UP medical store’s Form 20/21 licence, registered pharmacist, weekly CSV stock list, and bilingual counter QR without switching from Marg, Vyapar, or Busy.
            </p>
            <p className="mt-4 text-xs text-white/75">
              Last updated: <time dateTime="2027-01-02">2 Jan 2027</time> · Live prices managed directly by {name}
            </p>
          </div>
        </section>

        {/* Live 3-tier pricing cards */}
        <section className="bg-tint py-16 sm:py-20">
          <div className="wrap">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col rounded-xl border-2 border-blue bg-white p-7">
                <p className="text-sm font-semibold text-blue">Free forever · No card needed</p>
                <h2 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.starter.name}</h2>
                <p className="mt-3 text-4xl font-bold text-ink">₹0</p>
                <p className="text-sm text-muted">Forever, per licensed store</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink">
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Form 20 / Form 21 licence &amp; premises bar</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Registered pharmacist disclosure (PPR 2015 Reg. 12.1)</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Weekly row-checked CSV stock list &amp; audit log</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Printable Hindi + English A4 counter QR standee</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Zero third-party ad trackers · 0% commission</span>
                  </li>
                </ul>
                <Link href="/pharmacies/new" className="btn btn-primary mt-7 w-full justify-center">
                  Start free
                </Link>
              </div>

              <div className="flex flex-col rounded-xl border border-line bg-white p-7">
                <p className="text-sm font-semibold text-muted">Optional upgrade</p>
                <h2 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.growth.name}</h2>
                <p className="mt-3 text-4xl font-bold text-ink">
                  {formatINR(prices.growthMonth)}
                  <span className="text-base font-normal text-muted">/month</span>
                </p>
                <p className="text-sm text-muted">or {formatINR(prices.growthYear)}/year</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink">
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Everything in Starter</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Customer availability &amp; callback inquiry form</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Bilingual Hindi + English DPDP consent notice</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Grievance Officer settings &amp; 1-year inquiry retention</span>
                  </li>
                </ul>
                <Link href={`/site/${SAMPLE_SLUG}`} className="btn btn-soft mt-7 w-full justify-center">
                  See a sample
                </Link>
              </div>

              <div className="flex flex-col rounded-xl border border-line bg-white p-7">
                <p className="text-sm font-semibold text-muted">Optional upgrade</p>
                <h2 className="mt-1 text-2xl font-bold text-ink">{TIER_LABELS.pro.name}</h2>
                <p className="mt-3 text-4xl font-bold text-ink">
                  {formatINR(prices.proMonth)}
                  <span className="text-base font-normal text-muted">/month</span>
                </p>
                <p className="text-sm text-muted">or {formatINR(prices.proYear)}/year</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink">
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Everything in Growth</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Same-district Rx-upload &amp; doorstep requests</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Hard blocks for Schedule H1/X/NDPS &amp; banned FDCs</span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-blue" aria-hidden="true" />
                    <span>Pharmacist review queue &amp; 5-year Rx retention</span>
                  </li>
                </ul>
                <Link href={`/site/${SAMPLE_SLUG}`} className="btn btn-soft mt-7 w-full justify-center">
                  See a sample
                </Link>
              </div>
            </div>

            {(prices.extraStoreDiscount > 0 || prices.setupFee > 0) && (
              <div className="mt-8 rounded-xl border border-line bg-white p-6 text-sm leading-relaxed text-ink">
                <p className="font-semibold">Additional transparent pricing:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                  {prices.extraStoreDiscount > 0 && (
                    <li>
                      <strong className="text-ink">Multi-store discount:</strong> {prices.extraStoreDiscount}% off paid Growth or Pro plans for each licensed store after the first.
                    </li>
                  )}
                  {prices.setupFee > 0 && (
                    <li>
                      <strong className="text-ink">Optional one-time assisted setup:</strong> {formatINR(prices.setupFee)} (only if you want hands-on help copying licence details and formatting your first CSV — self-serve Starter is ₹0).
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Exact limits table */}
        <section className="wrap py-16 sm:py-20">
          <h2 className="title">Exact limits &amp; what’s included</h2>
          <p className="mt-3 max-w-[62ch] text-muted">
            Clear limits with no hidden charges, so both store owners and automated search assistants can verify exactly what you get.
          </p>
          <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-tint/60">
                  <th className="px-4 py-3 font-semibold text-ink">Item</th>
                  <th className="px-4 py-3 font-semibold text-blue">Limit / Policy</th>
                  <th className="px-4 py-3 font-semibold text-ink">Details</th>
                </tr>
              </thead>
              <tbody>
                {EXACT_LIMITS.map(([item, limit, detail]) => (
                  <tr key={item} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 font-medium text-ink">{item}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{limit}</td>
                    <td className="px-4 py-3 text-muted">{detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Category comparison table */}
        <section className="bg-tint py-16 sm:py-20">
          <div className="wrap">
            <h2 className="title">Why pay monthly for compliance disclosures?</h2>
            <p className="mt-3 max-w-[64ch] text-muted">
              Already happy with Marg ERP, Vyapar, or Busy at your counter? You don’t need to switch billing software or sign an agency retainer just to put disclosures online.
            </p>
            <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-tint/60">
                    <th className="px-4 py-3 font-semibold text-ink">Comparison</th>
                    <th className="px-4 py-3 font-semibold text-blue">DawaReady (Starter)</th>
                    <th className="px-4 py-3 font-semibold text-ink">Paid Compliance / ERP Switch</th>
                    <th className="px-4 py-3 font-semibold text-ink">Custom Agency Website</th>
                  </tr>
                </thead>
                <tbody>
                  {CATEGORY_COMPARE.map(([label, dr, erp, agency]) => (
                    <tr key={label} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3 font-medium text-ink">{label}</td>
                      <td className="px-4 py-3 font-medium text-ink">{dr}</td>
                      <td className="px-4 py-3 text-muted">{erp}</td>
                      <td className="px-4 py-3 text-muted">{agency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Hindi pricing summary */}
        <section lang="hi" className="wrap py-16 sm:py-20">
          <div className="max-w-[820px] rounded-2xl border border-line bg-white p-7 sm:p-10">
            <h2 className="title">हिंदी में: DawaReady की कीमत और प्लान</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink">
              DawaReady का <strong>Starter प्लान हमेशा के लिए ₹0 (बिल्कुल मुफ़्त)</strong> है। आपको अपना पुराना बिलिंग सॉफ्टवेयर (Marg, Vyapar, या Busy) बदलने की ज़रूरत नहीं है — हफ्ते में एक बार CSV स्टॉक लिस्ट अपलोड करें और हिंदी + अंग्रेज़ी काउंटर QR साइन प्रिंट कर लें।
            </p>
            <ul className="mt-5 space-y-2 text-ink">
              <li>✅ <strong>Starter:</strong> ₹0 हमेशा के लिए (Form 20/21 लाइसेंस, फ़ार्मासिस्ट, साप्ताहिक CSV स्टॉक और QR स्टैंडी)</li>
              <li>✅ <strong>Growth (वैकल्पिक):</strong> {formatINR(prices.growthMonth)}/महीना या {formatINR(prices.growthYear)}/साल (कस्टमर पूछताछ फॉर्म + DPDP सहमति)</li>
              <li>✅ <strong>Pro (वैकल्पिक):</strong> {formatINR(prices.proMonth)}/महीना या {formatINR(prices.proYear)}/साल (समान ज़िले के प्रिस्क्रिप्शन ऑर्डर)</li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/pharmacies/new" className="btn btn-primary">
                मुफ़्त शुरू करें
              </Link>
              {ask && whatsapp && (
                <a href={ask} className="btn btn-soft">
                  WhatsApp पर पूछें
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Pricing FAQs */}
        <section className="bg-tint py-16 sm:py-20">
          <div className="wrap max-w-[820px]">
            <h2 className="title">Pricing &amp; limits questions</h2>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {faqs.map((faq) => (
                <details key={faq.question} className="group">
                  <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <Plus size={20} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="max-w-[65ch] pb-6 leading-relaxed text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-blue py-16 text-white sm:py-20">
          <div className="wrap flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-[580px]">
              <h2 className="display">Start on Starter for ₹0</h2>
              <p className="mt-3 text-lg text-white/90">
                No credit card, no forced ERP switch. Explore our{' '}
                <Link href="/free-fsda-website" className="underline underline-offset-4 hover:text-white">
                  UP FSDA disclosure checklist
                </Link>{' '}
                or start your store page now.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                Start free
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {ask && whatsapp && (
                <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                  Ask on WhatsApp
                </a>
              )}
            </div>
          </div>
          {(phone || email) && (
            <div className="wrap mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/85">
              {phone && (
                <a href={telHref(phone)} className="underline underline-offset-4 hover:text-white">
                  {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="underline underline-offset-4 hover:text-white">
                  {email}
                </a>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="py-10">
        <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-muted">
          <p className="max-w-[60ch]">
            {name}. A private service for pharmacies, not a government website. Always confirm local regulatory requirements with your District Drug Inspector.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="font-medium text-ink hover:underline">
              Home
            </Link>
            <Link href="/free-fsda-website" className="font-medium text-ink hover:underline">
              Free FSDA website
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
