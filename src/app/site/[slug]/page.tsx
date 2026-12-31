import type { Metadata } from 'next';
import { Landing } from '@/components/public/Landing';
import { getPublicPharmacy } from '@/lib/public-pharmacy';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const live = await getPublicPharmacy((await params).slug);
  if (!live) return { title: 'Medicine stock, licence and pharmacist' };
  const { storeName, revenueDistrict } = live.store;
  return {
    title: { absolute: `${storeName}, ${revenueDistrict}` },
    description: `Check which medicines ${storeName} has in stock, with prices, its drug licence and its pharmacist.`,
  };
}

export default function Page() {
  return <Landing />;
}
