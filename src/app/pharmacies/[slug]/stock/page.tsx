import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { PharmacyStock } from '@/components/account/PharmacyStock';
import { whyStockLocked } from '@/lib/locked';
import { getStockDate, openPharmacy } from '@/lib/pharmacy';
import { getEarlierMatches } from '@/lib/stock-history';

export const metadata: Metadata = { title: 'Stock' };

export default async function StockPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/stock');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy, name } = membership;
  const [confirmedAt, earlier] = await Promise.all([getStockDate(pharmacy.id), getEarlierMatches(pharmacy.id)]);
  return (
    <PharmacyShell pharmacy={pharmacy}>
      <PharmacyStock
        pharmacyId={pharmacy.id}
        confirmedAt={confirmedAt}
        checker={name}
        locked={whyStockLocked(membership)}
        historyHref={`/pharmacies/${pharmacy.slug}/stock/history`}
        earlier={earlier}
      />
    </PharmacyShell>
  );
}
