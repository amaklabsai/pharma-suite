import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Standee } from '@/components/public/Standee';
import { getPublicPharmacy } from '@/lib/public-pharmacy';

export const metadata: Metadata = { title: 'Counter QR sign' };

export default async function QrStandeePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Here anyone can type any address into the sign. A live pharmacy prints its own from its dashboard, with the address fixed.
  if (await getPublicPharmacy(slug)) redirect(`/pharmacies/${slug}/qr`);
  return <Standee />;
}
