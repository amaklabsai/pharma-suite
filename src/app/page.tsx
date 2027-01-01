import type { Metadata } from 'next';
import { AdNotice } from '@/components/home/AdNotice';
import { Home } from '@/components/home/Home';
import { BUSINESS } from '@/lib/business';
import { getPrices } from '@/lib/prices';
import { homeGraphSchema, safeJsonLd } from '@/lib/seo/schema';

// The rest of the site stays out of search results. The sample's licence numbers are made up.
export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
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

export default async function Page() {
  const prices = await getPrices();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(homeGraphSchema(prices)) }} />
      <Home prices={prices} />
      {BUSINESS.metaPixel && <AdNotice />}
    </>
  );
}
