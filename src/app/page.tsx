import type { Metadata } from 'next';
import { AdNotice } from '@/components/home/AdNotice';
import { HOME_FAQS, Home } from '@/components/home/Home';
import { BUSINESS } from '@/lib/business';
import { getPrices } from '@/lib/prices';
import { faqPageSchema, homeGraphSchema, safeJsonLd } from '@/lib/seo/schema';

// The rest of the site stays out of search results. The sample's licence numbers are made up.
export const metadata: Metadata = {
  title: { absolute: `Free UP Pharmacy Website & Counter QR | ${BUSINESS.name}` },
  description:
    'Publish your UP medical store’s Form 20/21 licence, registered pharmacist, and weekly CSV stock list with a bilingual counter QR. Start free today.',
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
    title: `Put Your UP Medical Store Online Free | ${BUSINESS.name}`,
    description:
      'Skip ₹30,000 agency quotes. Give customers a clean mobile page with your drug licence, pharmacist, weekly stock, and counter QR sign.',
    images: [{ url: '/share.png', width: 1200, height: 630, alt: `${BUSINESS.name}: show your pharmacy’s licence, pharmacist and stock online` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Put Your UP Medical Store Online Free | ${BUSINESS.name}`,
    description:
      'A tracker-free Starter disclosure page and bilingual counter QR for Uttar Pradesh retail and hospital pharmacies.',
  },
};

// An admin's change redraws this page at once. This is only in case that fails.
export const revalidate = 300;

export default async function Page() {
  const prices = await getPrices();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(homeGraphSchema(prices)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqPageSchema(BUSINESS.url, HOME_FAQS)) }} />
      <Home prices={prices} />
      {BUSINESS.metaPixel && <AdNotice />}
    </>
  );
}
