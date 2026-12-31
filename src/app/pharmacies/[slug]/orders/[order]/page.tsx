import type { Metadata } from 'next';
import Link from 'next/link';
import { NoAccess } from '@/components/account/NoAccess';
import { Memo } from '@/components/dashboard/Memo';
import { getMemo } from '@/lib/memo';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Cash memo' };

export default async function MemoPage({ params }: { params: Promise<{ slug: string; order: string }> }) {
  const { slug, order } = await params;
  const { user, membership } = await openPharmacy(slug, `/orders/${order}`);
  if (!membership) return <NoAccess email={user.email} />;

  const home = `/pharmacies/${membership.pharmacy.slug}`;
  const memo = await getMemo(membership.pharmacy.id, order);
  if (!memo)
    return (
      <>
        <h1 className="title">No cash memo for this order</h1>
        <p className="mt-3 text-lg text-muted">A memo is made once the pharmacist approves an order.</p>
        <Link href={`${home}/orders`} className="btn btn-primary mt-7">
          Go to orders
        </Link>
      </>
    );
  const { store } = await getDetails(membership.pharmacy.id);
  return <Memo {...memo} store={store} back={{ href: `${home}/orders`, label: 'Orders' }} stockHref={`${home}/stock`} />;
}
