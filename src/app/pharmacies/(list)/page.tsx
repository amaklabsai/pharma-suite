import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { JoinPharmacy } from '@/components/account/JoinPharmacy';
import { PageStatus } from '@/components/account/PageStatus';
import { Note } from '@/components/ui';
import { getInvitedTo, getMemberships, isPlatformAdmin, requireUser } from '@/lib/access';

export const metadata: Metadata = { title: 'Your pharmacies' };

export default async function PharmaciesPage() {
  const user = await requireUser('/pharmacies');
  const [memberships, invitedTo, admin] = await Promise.all([getMemberships(), getInvitedTo(), isPlatformAdmin()]);
  const stores = new Intl.ListFormat('en-IN').format(invitedTo);
  if (memberships.length === 0 && invitedTo.length === 0) redirect(admin ? '/admin' : '/pharmacies/new');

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
          <h1 className="title [overflow-wrap:anywhere]">Join {stores}</h1>
          <p className="mt-3 text-lg text-muted [overflow-wrap:anywhere]">You are signed in as {user.email}, the address that was invited.</p>
          <div className="mt-7">
            <JoinPharmacy />
          </div>
        </div>
      ) : (
        <>
          <h1 className="title">Your pharmacies</h1>
          {invitedTo.length > 0 && (
            <div className="mt-6 rounded-panel bg-tint p-6">
              <h2 className="heading [overflow-wrap:anywhere]">{stores} invited you</h2>
              <JoinPharmacy knownName={memberships[0].name} />
            </div>
          )}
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
          <Link href="/pharmacies/new" className="btn btn-soft mt-8">
            Add another pharmacy
          </Link>
        </>
      )}
    </>
  );
}
