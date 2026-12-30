import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { StoreDetailsForm } from '@/components/account/DetailsForms';
import { whyLocked } from '@/lib/locked';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Store and licence' };

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/store');
  if (!membership) return <NoAccess email={user.email} />;

  const { stockLastUpdatedAt: _stock, ...store } = (await getDetails(membership.pharmacy.id)).store;
  return (
    <PharmacyShell pharmacy={membership.pharmacy}>
      <StoreDetailsForm pharmacyId={membership.pharmacy.id} saved={store} locked={whyLocked(membership)} />
    </PharmacyShell>
  );
}
