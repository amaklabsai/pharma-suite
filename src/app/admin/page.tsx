import type { Metadata } from 'next';
import Link from 'next/link';
import { PharmacyList } from '@/components/admin/PharmacyList';
import { Empty, Note } from '@/components/ui';
import { listPharmacies, requireAdmin } from '@/lib/admin';
import { countLabel, formatCount } from '@/lib/compliance';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminPage() {
  await requireAdmin('/admin');
  const { rows, total } = await listPharmacies();
  const toCheck = rows.filter((r) => r.toCheck).length;
  const create = (
    <Link href="/admin/new" className="btn btn-primary">
      Create a pharmacy
    </Link>
  );
  const others = (
    <>
      <Link href="/admin/prices" className="btn btn-soft">
        Plan prices
      </Link>
      <Link href="/admin/medicine-list" className="btn btn-soft">
        Medicine list
      </Link>
      <Link href="/admin/blog" className="btn btn-soft">
        Blog CMS
      </Link>
    </>
  );
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="title">Pharmacies</h1>
          {total > 0 && (
            <p className="mt-1.5 text-muted">
              {countLabel(total, 'pharmacy', 'pharmacies')} in all{toCheck > 0 ? `, ${formatCount(toCheck)} to check` : ''}.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {others}
          {total > 0 && create}
        </div>
      </div>
      {total > rows.length && (
        <Note tone="warn" className="mt-6">
          Only the newest {formatCount(rows.length)} are shown and searched.
        </Note>
      )}
      {total === 0 ? (
        <div className="mt-8">
          <Empty title="No pharmacies yet" action={create}>
            Owners can start one themselves from the home page. You can also create one here and invite its owner.
          </Empty>
        </div>
      ) : (
        <PharmacyList rows={rows} />
      )}
    </>
  );
}
