import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { getPublishedPosts } from '@/lib/blog/store';
import { BUSINESS, askHref } from '@/lib/business';
import { formatDateIN } from '@/lib/compliance';
import { blogIndexSchema, safeJsonLd } from '@/lib/seo/schema';

const PAGE_URL = `${BUSINESS.url}/blog`;
const PAGE_TITLE = 'Guides for Uttar Pradesh pharmacies';
const PAGE_DESCRIPTION =
  'Practical English and Hindi guides for retail and hospital pharmacies in Uttar Pradesh: Form 20/21 licence display, registered pharmacist details, weekly CSV stock lists, and counter QR signs.';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  robots: { index: true },
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: BUSINESS.name,
    locale: 'en_IN',
    title: 'Plain-English & Hindi Guides for UP Medical Stores | DawaReady',
    description:
      'Step-by-step checklists covering UP FSDA disclosures, Form 20/21 licences, pharmacist ID rules, Marg/Vyapar CSV exports, and billing-counter QR signs.',
    images: [{ url: '/share.png', width: 1200, height: 630, alt: `${BUSINESS.name} guides for Uttar Pradesh pharmacies` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Plain-English & Hindi Guides for UP Medical Stores | DawaReady',
    description:
      'Practical EN + HI compliance checklists for retail and hospital pharmacies across Uttar Pradesh.',
  },
};

const navLinkStyle = 'rounded-[10px] px-3 py-2.5 font-medium text-white/90 transition-colors hover:text-white';

export const revalidate = 300;

export default async function BlogIndexPage() {
  const posts = await getPublishedPosts();
  const { name, whatsapp } = BUSINESS;
  const ask = askHref('Hello, I read your pharmacy guides and have a question about a page for my store.');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(blogIndexSchema(posts)) }} />

      <header className="relative z-20 bg-blue text-white">
        <div className="wrap flex min-h-16 items-center gap-1">
          <Link href="/" className="mr-auto min-w-0 truncate py-3 text-[1.1875rem] font-bold tracking-[-0.015em]">
            {name}
          </Link>
          <nav aria-label="Main" className="-mr-3 flex items-center">
            <Link href="/#how" className={`${navLinkStyle} hidden md:block`}>
              How it works
            </Link>
            <Link href="/#plans" className={`${navLinkStyle} hidden sm:block`}>
              Prices
            </Link>
            <Link href="/blog" aria-current="page" className={`${navLinkStyle} text-white underline decoration-2 underline-offset-8`}>
              Guides
            </Link>
            <Link href="/signin" className={navLinkStyle}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="-mt-px bg-blue pb-14 pt-8 text-white sm:pb-20 sm:pt-12">
          <div className="wrap max-w-[780px]">
            <nav aria-label="Breadcrumb" className="mb-4 text-[0.9375rem] text-white/80">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-white hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-white">
                  Guides
                </li>
              </ol>
            </nav>
            <h1 className="display">Guides for Uttar Pradesh pharmacies</h1>
            <p className="mt-4 max-w-[44em] text-lg leading-normal text-white/90 sm:text-xl">
              Step-by-step checklists in English and Hindi for Form 20/21 drug licence details, registered pharmacist display, weekly CSV stock lists, and counter QR signs.
            </p>
          </div>
        </section>

        <section className="bg-tint py-14 sm:py-20">
          <div className="wrap">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-panel border border-blue/25 bg-white p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-blue">Core checklist &amp; free page</p>
                <p className="mt-1 text-lg font-semibold text-ink">
                  Free UP FSDA pharmacy website &amp; counter QR overview
                </p>
              </div>
              <Link href="/free-fsda-website" className="btn btn-primary">
                Open overview
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {posts.map((post) => (
                <article
                  key={post.slug}
                  lang={post.lang}
                  className="flex flex-col rounded-panel border border-line bg-white p-6 transition-colors hover:border-blue/40 sm:p-8"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[0.875rem] text-muted">
                    <span className="rounded-full bg-blue-soft px-2.5 py-0.5 font-semibold text-blue">
                      {post.lang === 'hi' ? 'हिन्दी' : 'EN'}
                    </span>
                    <span>{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.readingMinutes} min read</span>
                  </div>

                  <h2 className="heading mt-4 font-semibold text-ink">
                    <Link href={`/blog/${post.slug}`} className="hover:text-blue hover:underline underline-offset-4">
                      {post.title}
                    </Link>
                  </h2>

                  <p className="mt-3 flex-1 text-muted">{post.metaDescription}</p>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                    <span className="text-[0.875rem] text-muted">Updated {formatDateIN(post.updatedAt)}</span>
                    <Link href={`/blog/${post.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-blue hover:underline underline-offset-4">
                      {post.lang === 'hi' ? 'गाइड पढ़ें' : 'Read guide'}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-blue py-14 text-white sm:py-20">
          <div className="wrap flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-[560px]">
              <h2 className="title">Put your pharmacy’s details online free</h2>
              <p className="mt-3 text-lg text-white/90">
                Start with your drug licence, registered pharmacist, and weekly CSV stock list. Private software service — not affiliated with UP FSDA or any government body.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                Start free
              </Link>
              {whatsapp && ask && (
                <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                  Ask us on WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-10">
        <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-muted">
          <p className="max-w-[60ch]">
            {name}. A private service for pharmacies, not a government website. Always confirm regulatory specifics with your District Drug Inspector.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="font-medium text-ink hover:underline">
              Home
            </Link>
            <Link href="/privacy" className="font-medium text-ink hover:underline">
              Privacy
            </Link>
            <Link href="/medicine-terms" className="font-medium text-ink hover:underline">
              Medicine list terms
            </Link>
            <Link href="/signin" className="font-medium text-ink hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
