import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Plus } from '@phosphor-icons/react/dist/ssr';
import { getPublishedPostBySlug, getPublishedPosts } from '@/lib/blog/store';
import type { BlogPost } from '@/lib/blog/types';
import { BUSINESS, askHref } from '@/lib/business';
import { formatDateIN } from '@/lib/compliance';
import { blogPostSchema, faqPageSchema, safeJsonLd } from '@/lib/seo/schema';

/** Unique, non-cannibalizing Cluster → Pillar anchor text per guide slug. */
const PILLAR_LINK_MAP: Record<string, { anchor: string; context: string }> = {
  'up-fsda-pharmacy-website-requirements-2026': {
    anchor: 'free UP pharmacy disclosure website & counter QR overview',
    context: 'Ready to compare disclosure options side by side? Review our',
  },
  'free-online-page-medical-store-uttar-pradesh': {
    anchor: 'DawaReady UP pharmacy Starter page checklist',
    context: 'Want the full side-by-side comparison vs. paid agencies and marketplaces? See the',
  },
  'pharmacy-billing-counter-qr-code-guide': {
    anchor: 'bilingual counter QR & free pharmacy page setup',
    context: 'To publish your permanent store URL before printing your standee, start from the',
  },
  'weekly-medicine-stock-list-csv-guide': {
    anchor: 'UP FSDA pharmacy website & weekly stock disclosure hub',
    context: 'Need to connect your CSV workflow to a live disclosure page and QR standee? Visit the',
  },
  'form-20-21-drug-licence-pharmacist-display-guide': {
    anchor: 'Form 20/21 licence & pharmacist online page builder',
    context: 'When you are ready to display your verified licence and pharmacist details cleanly, open our',
  },
  'up-medical-store-online-page-hindi-guide': {
    anchor: 'यूपी फ़ार्मेसी के लिए मुफ़्त FSDA वेबसाइट और काउंटर QR पेज',
    context: 'सभी जानकारी, तुलना तालिका और योजनाएँ एक साथ देखने के लिए खोलें:',
  },
};

export const dynamicParams = true;
export const revalidate = 300;

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return {};

  const pageUrl = `${BUSINESS.url}/blog/${post.slug}`;
  const title = post.metaTitle.includes(BUSINESS.name) ? { absolute: post.metaTitle } : post.metaTitle;
  const locale = post.lang === 'hi' ? 'hi_IN' : 'en_IN';

  return {
    title,
    description: post.metaDescription,
    robots: { index: true },
    alternates: {
      canonical: pageUrl,
      languages: {
        [post.lang === 'hi' ? 'hi-IN' : 'en-IN']: pageUrl,
      },
    },
    openGraph: {
      type: 'article',
      url: pageUrl,
      siteName: BUSINESS.name,
      locale,
      title: post.metaTitle,
      description: post.metaDescription,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      section: post.category,
      images: [{ url: '/share.png', width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.metaTitle,
      description: post.metaDescription,
    },
  };
}

const navLinkStyle = 'rounded-[10px] px-3 py-2.5 font-medium text-white/90 transition-colors hover:text-white';

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allPosts] = await Promise.all([getPublishedPostBySlug(slug), getPublishedPosts()]);
  if (!post) notFound();

  const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
  const relatedPosts = post.relatedSlugs
    .map((s) => bySlug.get(s))
    .filter((p): p is BlogPost => Boolean(p) && p?.slug !== post.slug);

  const isHindi = post.lang === 'hi';
  const { name, whatsapp } = BUSINESS;
  const ask = askHref(
    isHindi
      ? `नमस्ते, मैंने आपकी गाइड "${post.title}" पढ़ी और अपने मेडिकल स्टोर के पेज के बारे में पूछना चाहता हूँ।`
      : `Hello, I read "${post.title}" and have a question about a page for my pharmacy.`,
  );

  const pageUrl = `${BUSINESS.url}/blog/${post.slug}`;
  const pillarLink = PILLAR_LINK_MAP[post.slug] ?? {
    anchor: 'free UP pharmacy disclosure page & counter QR',
    context: isHindi ? 'पूरी जानकारी और तुलना के लिए देखें:' : 'Explore the complete setup checklist on our',
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(blogPostSchema(post)) }} />
      {post.faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqPageSchema(pageUrl, post.faqs)) }} />
      )}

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
            <Link href="/blog" className={navLinkStyle}>
              Guides
            </Link>
            <Link href="/signin" className={navLinkStyle}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <article lang={post.lang}>
          <div className="-mt-px bg-tint border-b border-line pb-10 pt-8 sm:pb-14 sm:pt-12">
            <div className="wrap">
              <div className="max-w-[78ch]">
                <nav aria-label="Breadcrumb" className="mb-5 text-[0.9375rem] text-muted">
                  <ol className="flex flex-wrap items-center gap-2">
                    <li>
                      <Link href="/" className="hover:text-blue hover:underline">
                        {isHindi ? 'होम' : 'Home'}
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li>
                      <Link href="/blog" className="hover:text-blue hover:underline">
                        {isHindi ? 'गाइड' : 'Guides'}
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="text-ink truncate max-w-[36ch]">
                      {post.category}
                    </li>
                  </ol>
                </nav>

                <div className="flex flex-wrap items-center gap-2.5 text-[0.875rem] text-muted">
                  <span className="rounded-full bg-blue-soft px-2.5 py-0.5 font-semibold text-blue">
                    {isHindi ? 'हिन्दी' : 'EN'}
                  </span>
                  <span className="font-medium text-ink">{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {post.readingMinutes} {isHindi ? 'मिनट पढ़ें' : 'min read'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isHindi ? 'अपडेट:' : 'Updated'} <time dateTime={post.updatedAt}>{formatDateIN(post.updatedAt)}</time>
                  </span>
                </div>

                <h1 className="title mt-4 text-[clamp(1.875rem,1.4rem+1.8vw,2.625rem)] leading-[1.12] tracking-[-0.02em] text-ink">
                  {post.title}
                </h1>

                <p className="mt-4 text-[0.9375rem] text-muted">
                  {isHindi ? 'लेखक:' : 'By'}{' '}
                  <span className="font-medium text-ink">{post.author.name}</span> — {post.author.role}
                </p>
              </div>
            </div>
          </div>

          <div className="wrap py-10 sm:py-14">
            <div className="max-w-[78ch] space-y-10">
              {/* Direct TL;DR summary callout for quick scanning and AI citation */}
              <blockquote className="rounded-r-[12px] border-l-4 border-blue bg-blue-soft/60 px-6 py-5 text-[1.0625rem] leading-relaxed text-ink">
                <p className="mb-1.5 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-blue">
                  {isHindi ? 'संक्षेप में (TL;DR)' : 'TL;DR'}
                </p>
                <p>{post.tldr}</p>
              </blockquote>

              {/* Standalone extractable definition */}
              <section className="border-b border-line pb-8">
                <h2 className="title text-[1.5rem] sm:text-[1.75rem] text-ink">{post.definitionHeading}</h2>
                <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink">{post.definitionSentence}</p>
              </section>

              {/* Main article sections */}
              {post.sections.map((section) => (
                <section key={section.heading} className="space-y-4">
                  <h2 className="title text-[1.5rem] sm:text-[1.75rem] text-ink">{section.heading}</h2>

                  {section.paragraphs.map((paragraph, i) => (
                    <p key={i} className="text-[1.0625rem] leading-[1.68] text-ink/90">
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc space-y-2 pl-6 text-[1.0625rem] leading-relaxed text-ink/90">
                      {section.bullets.map((bullet, i) => (
                        <li key={i}>{bullet}</li>
                      ))}
                    </ul>
                  )}

                  {section.subSections && section.subSections.length > 0 && (
                    <div className="mt-6 space-y-6">
                      {section.subSections.map((sub) => (
                        <div key={sub.heading} className="space-y-3 border-l-2 border-line pl-5">
                          <h3 className="heading font-semibold text-ink">{sub.heading}</h3>
                          {sub.paragraphs.map((paragraph, i) => (
                            <p key={i} className="text-[1.0625rem] leading-[1.65] text-ink/90">
                              {paragraph}
                            </p>
                          ))}
                          {sub.bullets && sub.bullets.length > 0 && (
                            <ul className="list-disc space-y-1.5 pl-6 text-[1rem] leading-relaxed text-ink/90">
                              {sub.bullets.map((bullet, i) => (
                                <li key={i}>{bullet}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {section.table && (
                    <div className="mt-6 overflow-x-auto rounded-[12px] border border-line bg-white">
                      <table className="w-full min-w-[540px] border-collapse text-left text-[0.9375rem]">
                        <thead className="bg-tint text-ink">
                          <tr>
                            {section.table.headers.map((header) => (
                              <th key={header} scope="col" className="border-b border-line px-4 py-3 font-semibold">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {section.table.rows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="align-top">
                              {row.map((cell, cellIdx) => (
                                <td key={cellIdx} className={`px-4 py-3 leading-relaxed ${cellIdx === 0 ? 'font-medium text-ink' : 'text-muted'}`}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}

              {/* FAQ section: semantic HTML readable without JS (no restricted FAQPage JSON-LD) */}
              {post.faqs.length > 0 && (
                <section className="pt-4">
                  <h2 className="title text-[1.5rem] sm:text-[1.75rem] text-ink">
                    {isHindi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}
                  </h2>
                  <div className="mt-5 divide-y divide-line border-y border-line">
                    {post.faqs.map((faq) => (
                      <details key={faq.question} className="group">
                        <summary className="flex min-h-14 list-none items-center justify-between gap-6 py-4 text-[1.0625rem] font-medium text-ink [&::-webkit-details-marker]:hidden">
                          {faq.question}
                          <Plus size={18} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-45" />
                        </summary>
                        <p className="max-w-[68ch] pb-5 text-[1rem] leading-relaxed text-muted">{faq.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              )}

              {/* Compliance disclosure */}
              <p className="rounded-[12px] border border-line bg-tint px-5 py-4 text-[0.9375rem] leading-relaxed text-muted">
                {isHindi
                  ? 'अस्वीकरण: DawaReady एक निजी सॉफ्टवेयर सेवा है और यह UP FSDA या किसी सरकारी विभाग से जुड़ी नहीं है। कृपया लागू नियमों की पुष्टि अपने ज़िला ड्रग इंस्पेक्टर से करें।'
                  : 'Note: DawaReady is a private software service and is not affiliated with or approved by UP FSDA or any government body. Always confirm applicable disclosure requirements with your District Drug Inspector.'}
              </p>

              {/* Cluster -> Pillar internal link with unique anchor text */}
              <p className="rounded-[12px] border border-blue/25 bg-blue-soft/40 px-5 py-4 text-[1rem] leading-relaxed text-ink">
                {pillarLink.context}{' '}
                <Link href="/free-fsda-website" className="font-semibold text-blue underline underline-offset-4 hover:text-ink">
                  {pillarLink.anchor}
                </Link>
                .
              </p>
            </div>

            {/* Related guides */}
            {relatedPosts.length > 0 && (
              <section className="mt-14 border-t border-line pt-12">
                <h2 className="title text-[1.5rem] text-ink">{isHindi ? 'संबंधित गाइड' : 'Related guides'}</h2>
                <div className="mt-6 grid gap-5 md:grid-cols-3">
                  {relatedPosts.map((related) => (
                    <article
                      key={related.slug}
                      lang={related.lang}
                      className="flex flex-col rounded-panel border border-line bg-white p-5 transition-colors hover:border-blue/40"
                    >
                      <span className="text-[0.8125rem] font-medium text-muted">
                        {related.lang === 'hi' ? 'हिन्दी' : 'EN'} · {related.readingMinutes} min read
                      </span>
                      <h3 className="mt-2 font-semibold leading-snug text-ink">
                        <Link href={`/blog/${related.slug}`} className="hover:text-blue hover:underline underline-offset-4">
                          {related.title}
                        </Link>
                      </h3>
                      <Link
                        href={`/blog/${related.slug}`}
                        className="mt-auto inline-flex items-center gap-1 pt-4 text-[0.9375rem] font-semibold text-blue hover:underline underline-offset-4"
                      >
                        {related.lang === 'hi' ? 'पढ़ें' : 'Read'}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* CTA band */}
          <section className="mt-8 bg-blue py-14 text-white sm:py-20">
            <div className="wrap grid items-end gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="max-w-[600px]">
                <h2 className="title text-[clamp(1.625rem,1.3rem+1.6vw,2.25rem)]">{post.ctaHeading}</h2>
                <p className="mt-3 text-lg text-white/90">{post.ctaBody}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                  {isHindi ? 'मुफ़्त शुरू करें' : 'Start free'}
                </Link>
                {whatsapp && ask && (
                  <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                    {isHindi ? 'WhatsApp पर पूछें' : 'Ask us on WhatsApp'}
                  </a>
                )}
              </div>
            </div>
          </section>
        </article>
      </main>

      <footer className="py-10">
        <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-muted">
          <p className="max-w-[60ch]">
            {name}. A private service for pharmacies, not a government website. The page is made for you, and what it says is yours to keep correct.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="font-medium text-ink hover:underline">
              Home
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
            <Link href="/signin" className="font-medium text-ink hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
