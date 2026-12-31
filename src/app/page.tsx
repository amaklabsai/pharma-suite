import type { Metadata } from 'next';
import { Home } from '@/components/home/Home';
import { BUSINESS } from '@/lib/business';

// The rest of the site stays out of search results. The sample's licence numbers are made up.
export const metadata: Metadata = { robots: { index: true }, alternates: { canonical: BUSINESS.url } };

export default function Page() {
  return <Home />;
}
