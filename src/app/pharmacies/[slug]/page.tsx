import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageStatus } from '@/components/account/PageStatus';
import { People } from '@/components/account/People';
import { Facts, Note } from '@/components/ui';
import { getMembership, getMemberships, getPeople, getTakeDownReason, requireUser } from '@/lib/access';
import { TIER_LABELS, formatDateIN } from '@/lib/compliance';

export const metadata: Metadata = { title: 'Your pharmacy' };

export default async function PharmacyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/pharmacies/${slug}`);
  const membership = await getMembership(slug);

  if (!membership) {
    // Probably just invited and following a link: they have to join first.
    if ((await getMemberships()).length === 0) redirect('/pharmacies');
    return (
      <>
        <h1 className="title">You don’t have access to this pharmacy</h1>
        <p className="mt-3 text-lg text-muted [overflow-wrap:anywhere]">
          You are signed in as {user.email}. Check the address, or ask the owner to invite you.
        </p>
        <Link href="/pharmacies" className="btn btn-primary mt-7">
          See your pharmacies
        </Link>
      </>
    );
  }

  const { pharmacy: p, role } = membership;
  const [{ people, invitations }, takenDown] = await Promise.all([getPeople(p.id), p.status === 'suspended' ? getTakeDownReason(p.id) : null]);
  return (
    <>
      <h1 className="title [overflow-wrap:anywhere]">{p.storeName}</h1>
      <PageStatus status={p.status} className="mt-2" />
      {takenDown && (
        <Note tone="bad" className="mt-6 [overflow-wrap:anywhere]">
          <p>{takenDown}</p>
          <p>Customers can’t see the page until the platform restores it.</p>
        </Note>
      )}
      {p.lapsed && (
        <Note tone="bad" className="mt-6">
          The plan ended on {formatDateIN(p.paidUntil)}. Stock and details can’t be edited until it is renewed.
          {p.status === 'live' && ' The public page stays up for 30 days after that date.'}
        </Note>
      )}
      <Facts
        className="mt-6 border-y border-line"
        items={[
          ['Package', TIER_LABELS[p.tier].name],
          ['Paid until', formatDateIN(p.paidUntil)],
          ['Web address', `/site/${p.slug}`],
          ['Your role', role === 'owner' ? 'Owner' : 'Staff'],
        ]}
      />
      <Note className="mt-6">Stock, licence details and customer requests will open here once they are connected to your account.</Note>
      <People pharmacyId={p.id} storeName={p.storeName} me={user.id} viewer={role} people={people} invitations={invitations} />
    </>
  );
}
