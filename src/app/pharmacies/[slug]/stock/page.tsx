import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { PharmacyStock } from '@/components/account/PharmacyStock';
import { whyStockLocked } from '@/lib/locked';
import { getStockDate, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Stock' };

export default async function StockPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/stock');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy, name } = membership;
  return (
    <PharmacyShell pharmacy={pharmacy}>
      <PharmacyStock pharmacyId={pharmacy.id} confirmedAt={await getStockDate(pharmacy.id)} checker={name} locked={whyStockLocked(membership)} />
    </PharmacyShell>
  );
}
