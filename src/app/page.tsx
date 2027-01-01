import type { Metadata } from 'next';
import { AdNotice } from '@/components/home/AdNotice';
import { Home } from '@/components/home/Home';
import { BUSINESS } from '@/lib/business';
import { TIER_LABELS } from '@/lib/compliance';
import type { Prices } from '@/lib/plans';
import { getPrices } from '@/lib/prices';

// The rest of the site stays out of search results. The sample's licence numbers are made up.
export const metadata: Metadata = {
  robots: { index: true },
  alternates: { canonical: BUSINESS.url },
  openGraph: {
    type: 'website',
    url: BUSINESS.url,
    siteName: BUSINESS.name,
    locale: 'en_IN',
    images: [{ url: '/share.png', width: 1200, height: 630, alt: `${BUSINESS.name}: show your pharmacy’s licence, pharmacist and stock online` }],
  },
  twitter: { card: 'summary_large_image' },
};

// An admin's change redraws this page at once. This is only in case that fails.
export const revalidate = 300;

/** What the page says, in the form search engines read. Put nothing here that the page doesn't show. */
function forSearchEngines(prices: Prices) {
  const { name, url, phone, email } = BUSINESS;
  const areaServed = { '@type': 'State', name: 'Uttar Pradesh' };
  const paid = (plan: string, month: number, year: number) => ({
    '@type': 'Offer',
    name: plan,
    priceCurrency: 'INR',
    price: year,
    priceSpecification: [
      { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', price: year, unitCode: 'ANN' },
      { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', price: month, unitCode: 'MON' },
    ],
  });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${url}/#organization`,
        name,
        url,
        logo: `${url}/logo.png`,
        email: email || undefined,
        telephone: phone || undefined,
        areaServed,
      },
      { '@type': 'WebSite', '@id': `${url}/#website`, name, url, inLanguage: 'en-IN', publisher: { '@id': `${url}/#organization` } },
      {
        '@type': 'Service',
        name: 'Public page for a pharmacy',
        serviceType: 'Pharmacy website',
        provider: { '@id': `${url}/#organization` },
        areaServed,
        offers: [
          { '@type': 'Offer', name: TIER_LABELS.starter.name, priceCurrency: 'INR', price: 0 },
          paid(TIER_LABELS.growth.name, prices.growthMonth, prices.growthYear),
          paid(TIER_LABELS.pro.name, prices.proMonth, prices.proYear),
        ],
      },
    ],
  };
}

export default async function Page() {
  const prices = await getPrices();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(forSearchEngines(prices)).replace(/</g, '\\u003c') }} />
      <Home prices={prices} />
      {BUSINESS.metaPixel && <AdNotice />}
    </>
  );
}
