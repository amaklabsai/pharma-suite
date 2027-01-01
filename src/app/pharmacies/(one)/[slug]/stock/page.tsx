import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyStock } from '@/components/account/PharmacyStock';
import { TermsLine } from '@/components/account/SuggestionTerms';
import { whyStockLocked } from '@/lib/locked';
import { getStockDate, getSuggestionState, openPharmacy } from '@/lib/pharmacy';
import { getEarlierMatches } from '@/lib/stock-history';

export const metadata: Metadata = { title: 'Stock' };

export default async function StockPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/stock');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy, name, role } = membership;
  const [confirmedAt, earlier, suggestions] = await Promise.all([getStockDate(pharmacy.id), getEarlierMatches(pharmacy.id), getSuggestionState(pharmacy.id)]);
  return (
    <>
      <PharmacyStock
        pharmacyId={pharmacy.id}
        confirmedAt={confirmedAt}
        checker={name}
        locked={whyStockLocked(membership)}
        historyHref={`/pharmacies/${pharmacy.slug}/stock/history`}
        earlier={earlier}
        suggestions={suggestions}
        owner={role === 'owner'}
        storeHref={`/pharmacies/${pharmacy.slug}/store`}
      />
      {suggestions.accepted && <TermsLine listDay={suggestions.listDay} />}
    </>
  );
}
