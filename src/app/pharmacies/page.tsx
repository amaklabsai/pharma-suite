import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { JoinPharmacy } from '@/components/account/JoinPharmacy';
import { PageStatus } from '@/components/account/PageStatus';
import { Note } from '@/components/ui';
import { getMemberships, isPlatformAdmin, requireUser } from '@/lib/access';

export const metadata: Metadata = { title: 'Your pharmacies' };

export default async function PharmaciesPage() {
  const user = await requireUser('/pharmacies');
  const [memberships, admin] = await Promise.all([getMemberships(), isPlatformAdmin()]);
  if (admin && memberships.length === 0) redirect('/admin');

  return (
    <>
      {admin && (
        <Note tone="blue" className="mb-8">
          You are a platform admin.{' '}
          <Link href="/admin" className="link">
            Open the admin dashboard
          </Link>
        </Note>
      )}
      {memberships.length === 0 ? (
        <div className="max-w-md">
          <h1 className="title">Join your pharmacy</h1>
          <p className="mt-3 text-lg text-muted [overflow-wrap:anywhere]">
            You are signed in as {user.email}. If a pharmacy invited this address, you can join it now.
          </p>
          <JoinPharmacy email={user.email} />
        </div>
      ) : (
        <>
          <h1 className="title">Your pharmacies</h1>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {memberships.map(({ role, pharmacy: p }) => (
              <li key={p.id}>
                <Link href={`/pharmacies/${p.slug}`} className="group flex items-center justify-between gap-5 py-4">
                  <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">
                    <span className="block text-[1.0625rem] font-semibold group-hover:underline">{p.storeName}</span>
                    <PageStatus status={p.status} className="text-[0.9375rem]" />
                  </span>
                  <span className="shrink-0 text-muted">{role === 'owner' ? 'Owner' : 'Staff'}</span>
                </Link>
              </li>
            ))}
          </ul>
          <JoinPharmacy email={user.email} knownName={memberships[0].name} />
        </>
      )}
    </>
  );
}
