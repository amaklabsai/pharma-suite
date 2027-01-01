import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PagePanel } from '@/components/account/PagePanel';
import { PharmacyToday } from '@/components/account/PharmacyToday';
import { getActivity } from '@/lib/activity';
import { missingDetails } from '@/lib/disclosures';
import { freshnessText, rulesAhead, todayInWords } from '@/lib/labels';
import { getDetails, getStockProblems, getWaiting, openPharmacy } from '@/lib/pharmacy';
import { getTodos } from '@/lib/todos';

export const metadata: Metadata = { title: 'Today' };

export default async function TodayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug);
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p, name } = membership;
  const [[details, problems], { questions, orders }, activity] = await Promise.all([
    getDetails(p.id).then(async (d) => [d, await getStockProblems(p.id, d.store.stockLastUpdatedAt, d.store.hospitalPtrPtcMode)] as const),
    getWaiting(p.id, p.tier),
    getActivity(p.id, 4),
  ]);
  const { store, pharmacist, medicineCount: count, audit } = details;
  const gaps = missingDetails(store, pharmacist, count);
  const todos = getTodos({
    tier: p.tier,
    store,
    pharmacist,
    gaps,
    waiting: { orders: orders?.new ?? 0, questions: questions?.new ?? 0, complaints: questions?.complaints ?? 0 },
    stock: { count, confirmedAt: store.stockLastUpdatedAt, ...problems },
    audit,
  });

  return (
    <PharmacyToday
      pharmacyId={p.id}
      home={`/pharmacies/${p.slug}`}
      day={todayInWords()}
      todos={todos}
      fresh={freshnessText(store.stockLastUpdatedAt)}
      confirmedBy={details.stockConfirmedBy}
      activity={activity}
      ahead={rulesAhead()}
      toCheck={count > 0 && !p.lapsed ? { checker: name, count } : null}
    >
      <PagePanel membership={membership} missing={gaps.length} />
    </PharmacyToday>
  );
}
