import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { StockHistory } from '@/components/account/StockHistory';
import { getDetails, openPharmacy } from '@/lib/pharmacy';
import { HISTORY_SHOWN, getStockHistory } from '@/lib/stock-history';

export const metadata: Metadata = { title: 'Past stock updates' };

export default async function StockHistoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/stock/history');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy } = membership;
  const [updates, { store }] = await Promise.all([getStockHistory(pharmacy.id), getDetails(pharmacy.id)]);
  return (
    <PharmacyShell pharmacy={pharmacy}>
      <StockHistory updates={updates} full={updates.length === HISTORY_SHOWN} slug={pharmacy.slug} licence={store.form20Number} />
    </PharmacyShell>
  );
}
