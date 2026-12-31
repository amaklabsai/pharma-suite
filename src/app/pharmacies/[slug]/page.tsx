import type { Metadata } from 'next';
import Link from 'next/link';
import { NoAccess } from '@/components/account/NoAccess';
import { People } from '@/components/account/People';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { PublishButton } from '@/components/account/PublishButton';
import { SetupList } from '@/components/account/SetupList';
import { Facts, Note } from '@/components/ui';
import { getPeople, getTakeDownReason } from '@/lib/access';
import { TIER_LABELS, countLabel, formatDateIN } from '@/lib/compliance';
import { missingDetails } from '@/lib/disclosures';
import { getDetails, getWaiting, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Your pharmacy' };

export default async function PharmacyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug);
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p, role } = membership;
  const [{ people, invitations }, details, waiting, takenDown] = await Promise.all([
    getPeople(p.id),
    getDetails(p.id),
    getWaiting(p.id, p.tier),
    p.status === 'suspended' ? getTakeDownReason(p.id) : null,
  ]);
  const gaps = missingDetails(details.store, details.pharmacist, details.medicineCount);
  const title = {
    live: 'Your page is live',
    draft: gaps.length > 0 ? `${countLabel(gaps.length, 'detail')} to add before publishing` : 'Ready to publish',
    suspended: 'Your page was taken down',
    unpaid: 'Your page is hidden',
  }[p.status];

  return (
    <PharmacyShell pharmacy={p}>
      <h1 className="title">{title}</h1>
      {takenDown && (
        <Note tone="bad" className="mt-6 [overflow-wrap:anywhere]">
          <p>{takenDown}</p>
          <p>Customers can’t see the page until the platform restores it.</p>
        </Note>
      )}
      {p.lapsed && (
        <Note tone="bad" className="mt-6">
          The plan ended on {formatDateIN(p.paidUntil)}. Stock and details can’t be edited until it is renewed or moved to Starter, which is free.
          {p.status === 'live' && ' The public page stays up for 30 days after that date.'}
        </Note>
      )}
      <SetupList slug={p.slug} tier={p.tier} details={details} gaps={gaps} waiting={waiting} />
      {role === 'owner' && p.status === 'draft' && gaps.length === 0 && !p.lapsed && <PublishButton pharmacyId={p.id} live={false} />}
      {role === 'owner' && p.status === 'live' && <PublishButton pharmacyId={p.id} live />}

      <Facts
        className="mt-10 border-y border-line"
        items={[
          ['Package', TIER_LABELS[p.tier].name],
          p.paidUntil ? ['Paid until', formatDateIN(p.paidUntil)] : ['Price', 'Free'],
          [
            'Web address',
            p.status === 'live' ? (
              <Link key="a" href={`/site/${p.slug}`} className="link">
                {`/site/${p.slug}`}
              </Link>
            ) : (
              `/site/${p.slug}`
            ),
          ],
          ['Your role', role === 'owner' ? 'Owner' : 'Staff'],
        ]}
      />
      <People pharmacyId={p.id} storeName={p.storeName} me={user.id} viewer={role} people={people} invitations={invitations} />
    </PharmacyShell>
  );
}
