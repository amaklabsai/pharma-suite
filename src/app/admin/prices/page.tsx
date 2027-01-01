import type { Metadata } from 'next';
import Link from 'next/link';
import { PriceForm } from '@/components/admin/PriceForm';
import { requireAdmin } from '@/lib/admin';
import { formatDateIN } from '@/lib/compliance';
import { toIndianDate } from '@/lib/plan-dates';
import { priceChanges } from '@/lib/plans';
import { getPriceLists } from '@/lib/prices';

export const metadata: Metadata = { title: 'Plan prices' };

/** How many past changes are listed. */
const SHOWN = 20;

export default async function PricesPage() {
  await requireAdmin('/admin/prices');
  // One more than is listed, to say what the oldest of them changed.
  const lists = await getPriceLists(SHOWN + 1);
  const changes = lists.slice(0, -1).map((list, i) => ({ ...list, changed: priceChanges(lists[i + 1].prices, list.prices) }));
  return (
    <div className="max-w-2xl">
      <Link href="/admin" className="link">
        All pharmacies
      </Link>
      <h1 className="title mt-4">Plan prices</h1>
      <p className="mt-3 text-lg text-muted">
        These show on the{' '}
        <Link href="/#plans" className="link">
          home page
        </Link>
        . A change doesn’t touch the plan or last paid day of any pharmacy you already have.
      </p>
      {/* Keyed so the form starts again from what was really saved. */}
      <PriceForm key={lists[0].id} saved={lists[0].prices} />

      <h2 className="heading mt-14">Past changes</h2>
      {changes.length === 0 ? (
        <p className="mt-1 text-muted">The prices haven’t been changed yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {changes.map((c) => (
            <li key={c.id} className="py-3 leading-snug [overflow-wrap:anywhere]">
              {c.changed.map((p) => (
                <p key={p.key}>
                  {p.label}: {p.from} to {p.to}
                </p>
              ))}
              {c.changed.length === 0 && <p>Saved again with the same prices</p>}
              <p className="mt-0.5 text-[0.9375rem] text-muted">
                {c.setBy || 'An admin'}, {formatDateIN(toIndianDate(c.setAt))}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
