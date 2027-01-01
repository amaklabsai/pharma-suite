import type { BlogPost } from '@/lib/blog/types';
import { BUSINESS } from '@/lib/business';
import { TIER_LABELS } from '@/lib/compliance';
import type { Prices } from '@/lib/plans';

/** Serialize JSON-LD safely for inline <script> injection inside SSR HTML. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function organizationNode() {
  const { name, url, phone, email } = BUSINESS;
  return {
    '@type': 'Organization',
    '@id': `${url}/#organization`,
    name,
    url,
    logo: {
      '@type': 'ImageObject',
      url: `${url}/logo.png`,
    },
    email: email || undefined,
    telephone: phone || undefined,
    areaServed: { '@type': 'State', name: 'Uttar Pradesh' },
    sameAs: [
      'https://dev.to/amak_labs',
      'https://github.com/amaklabsai',
      'https://medium.com/@amarkounsal',
    ],
    knowsAbout: [
      'UP FSDA pharmacy website disclosure',
      'Form 20 and Form 21 retail drug licence',
      'Registered pharmacist online display PPR 2015',
      'Pharmacy billing counter QR code',
      'Weekly medicine stock list CSV',
    ],
    ...(phone || email
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            telephone: phone || undefined,
            email: email || undefined,
            areaServed: 'IN-UP',
            availableLanguage: ['English', 'Hindi'],
          },
        }
      : {}),
  };
}

function planOffers(prices: Prices) {
  const paidOffer = (plan: string, month: number, year: number) => ({
    '@type': 'Offer',
    name: plan,
    priceCurrency: 'INR',
    price: year,
    priceSpecification: [
      { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', price: year, unitCode: 'ANN' },
      { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', price: month, unitCode: 'MON' },
    ],
  });

  return [
    { '@type': 'Offer', name: TIER_LABELS.starter.name, priceCurrency: 'INR', price: 0 },
    paidOffer(TIER_LABELS.growth.name, prices.growthMonth, prices.growthYear),
    paidOffer(TIER_LABELS.pro.name, prices.proMonth, prices.proYear),
  ];
}

function estimateWordCount(post: BlogPost): number {
  const parts: string[] = [post.title, post.tldr, post.definitionHeading, post.definitionSentence];
  for (const section of post.sections) {
    parts.push(section.heading, ...section.paragraphs, ...(section.bullets ?? []));
    for (const sub of section.subSections ?? []) {
      parts.push(sub.heading, ...sub.paragraphs, ...(sub.bullets ?? []));
    }
    if (section.table) {
      parts.push(...section.table.headers, ...section.table.rows.flat());
    }
  }
  for (const faq of post.faqs) {
    parts.push(faq.question, faq.answer);
  }
  return parts
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/** Homepage structured data: Organization, WebSite, SoftwareApplication, and Service with INR Offers. */
export function homeGraphSchema(prices: Prices) {
  const { name, url } = BUSINESS;
  const areaServed = { '@type': 'State', name: 'Uttar Pradesh' };
  const offers = planOffers(prices);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'WebSite',
        '@id': `${url}/#website`,
        name,
        url,
        inLanguage: ['en-IN', 'hi-IN'],
        publisher: { '@id': `${url}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}/#app`,
        name,
        url,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        inLanguage: ['en-IN', 'hi-IN'],
        description:
          'Online disclosure page for Uttar Pradesh retail and hospital pharmacies showing drug licence, registered pharmacist, weekly CSV stock list, and printable Hindi and English counter QR sign.',
        publisher: { '@id': `${url}/#organization` },
        areaServed,
        offers,
      },
      {
        '@type': 'Service',
        '@id': `${url}/#service`,
        name: 'Public page for a pharmacy',
        serviceType: 'Pharmacy website',
        provider: { '@id': `${url}/#organization` },
        areaServed,
        offers,
      },
    ],
  };
}

/** Blog index structured data: CollectionPage + BreadcrumbList. */
export function blogIndexSchema(posts: BlogPost[]) {
  const { name, url } = BUSINESS;
  const pageUrl = `${url}/blog`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: `Guides for Uttar Pradesh pharmacies | ${name}`,
        description:
          'Practical English and Hindi guides for retail and hospital pharmacies in Uttar Pradesh covering Form 20/21 licence disclosures, registered pharmacist display, weekly CSV stock lists, and counter QR signs.',
        inLanguage: ['en-IN', 'hi-IN'],
        isPartOf: { '@id': `${url}/#website` },
        publisher: { '@id': `${url}/#organization` },
        hasPart: posts.map((post) => ({
          '@type': 'BlogPosting',
          '@id': `${url}/blog/${post.slug}#article`,
          headline: post.title,
          url: `${url}/blog/${post.slug}`,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          inLanguage: post.lang === 'hi' ? 'hi-IN' : 'en-IN',
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: url },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: pageUrl },
        ],
      },
    ],
  };
}

/** Article structured data: BlogPosting + BreadcrumbList. Intentionally excludes restricted FAQPage schema. */
export function blogPostSchema(post: BlogPost) {
  const { name, url } = BUSINESS;
  const pageUrl = `${url}/blog/${post.slug}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${pageUrl}#article`,
        headline: post.title,
        description: post.metaDescription,
        inLanguage: post.lang === 'hi' ? 'hi-IN' : 'en-IN',
        author: {
          '@type': 'Person',
          name: post.author.name,
          jobTitle: post.author.role,
        },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': pageUrl,
        },
        url: pageUrl,
        image: `${url}/share.png`,
        publisher: {
          '@type': 'Organization',
          '@id': `${url}/#organization`,
          name,
          url,
          logo: {
            '@type': 'ImageObject',
            url: `${url}/logo.png`,
          },
        },
        keywords: [post.primaryKeyword, ...post.secondaryKeywords].join(', '),
        articleSection: post.category,
        wordCount: estimateWordCount(post),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: url },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${url}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: pageUrl },
        ],
      },
    ],
  };
}

/** Dedicated /free-fsda-website landing page structured data: BreadcrumbList + WebPage + Service. */
export function freeFsdaPageSchema(prices: Prices) {
  const { name, url } = BUSINESS;
  const pageUrl = `${url}/free-fsda-website`;
  const description =
    'Set up your UP pharmacy’s Form 20/21 licence, pharmacist & weekly CSV stock page with a bilingual counter QR. Starter plan is ₹0 — start free today.';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${url}/` },
          { '@type': 'ListItem', position: 2, name: 'Free FSDA website', item: pageUrl },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `Free FSDA website and counter QR for UP pharmacies | ${name}`,
        description,
        datePublished: '2027-01-02',
        dateModified: '2027-01-02',
        inLanguage: ['en-IN', 'hi-IN'],
        isPartOf: { '@id': `${url}/#website` },
        publisher: { '@id': `${url}/#organization` },
      },
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: 'Free FSDA disclosure website and counter QR for UP pharmacies',
        serviceType: 'Pharmacy disclosure website',
        description:
          'A public disclosure page for licensed retail and hospital pharmacies in Uttar Pradesh showing Form 20/21 drug licence details, registered pharmacist details, weekly-updated CSV medicine stock list, and a printable Hindi and English billing-counter QR sign.',
        provider: { '@id': `${url}/#organization` },
        areaServed: { '@type': 'State', name: 'Uttar Pradesh' },
        audience: {
          '@type': 'BusinessAudience',
          audienceType: 'Licensed retail and hospital pharmacies in Uttar Pradesh',
        },
        availableLanguage: ['en', 'hi'],
        offers: planOffers(prices),
      },
    ],
  };
}

/** Standalone FAQPage JSON-LD block for AEO and AI answer extraction (emit as its own <script> tag). */
export function faqPageSchema(pageUrl: string, faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/** Dedicated /pricing structured data: Organization + BreadcrumbList + WebPage + Service with live INR Offers. */
export function pricingPageSchema(prices: Prices) {
  const { name, url } = BUSINESS;
  const pageUrl = `${url}/pricing`;
  const description =
    'DawaReady Starter is ₹0 forever for UP pharmacy disclosures & counter QR. Keep Marg/Vyapar/Busy. Compare Starter, Growth & Pro limits.';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organizationNode(),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${url}/` },
          { '@type': 'ListItem', position: 2, name: 'Pricing', item: pageUrl },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `DawaReady Pricing — ₹0 UP Pharmacy Website & Plans | ${name}`,
        description,
        datePublished: '2027-01-02',
        dateModified: '2027-01-02',
        inLanguage: ['en-IN', 'hi-IN'],
        isPartOf: { '@id': `${url}/#website` },
        publisher: { '@id': `${url}/#organization` },
      },
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: 'DawaReady pharmacy compliance website plans',
        serviceType: 'Pharmacy disclosure website',
        description:
          'Starter disclosure page is ₹0 forever with no forced ERP migration. Optional Growth and Pro plans add DPDP-ready customer inquiries and same-district prescription-verified orders.',
        provider: { '@id': `${url}/#organization` },
        areaServed: { '@type': 'State', name: 'Uttar Pradesh' },
        availableLanguage: ['en', 'hi'],
        offers: planOffers(prices),
      },
    ],
  };
}
