import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacySign } from '@/components/account/PharmacyQr';
import { publicUrl } from '@/lib/business';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Counter QR sign' };

export default async function SignPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/qr/sign');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p } = membership;
  const home = `/pharmacies/${p.slug}`;
  // The page before says why there is nothing to print yet.
  if (p.status !== 'live') redirect(`${home}/qr`);
  const { store, pharmacist } = await getDetails(p.id);
  return <PharmacySign url={publicUrl(p.slug)} home={home} store={store} pharmacist={pharmacist} />;
}
