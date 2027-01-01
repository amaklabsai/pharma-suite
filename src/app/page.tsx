import type { Metadata } from 'next';
import { Home } from '@/components/home/Home';
import { BUSINESS } from '@/lib/business';
import { getPrices } from '@/lib/prices';

// The rest of the site stays out of search results. The sample's licence numbers are made up.
export const metadata: Metadata = { robots: { index: true }, alternates: { canonical: BUSINESS.url } };

// An admin's change redraws this page at once. This is only in case that fails.
export const revalidate = 300;

export default async function Page() {
  return <Home prices={await getPrices()} />;
}
