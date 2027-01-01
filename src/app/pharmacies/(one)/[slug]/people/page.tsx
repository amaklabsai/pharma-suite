import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PagePanel } from '@/components/account/PagePanel';
import { People } from '@/components/account/People';
import { SectionTitle } from '@/components/SectionTitle';
import { Facts } from '@/components/ui';
import { getPeople } from '@/lib/access';
import { ownUrl, publicUrl } from '@/lib/business';
import { TIER_LABELS, formatDateIN } from '@/lib/compliance';
import { missingDetails } from '@/lib/disclosures';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Page and people' };

export default async function PeoplePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/people');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p, role } = membership;
  const [{ people, invitations }, { store, pharmacist, medicineCount }] = await Promise.all([getPeople(p.id), getDetails(p.id)]);
  return (
    <>
      <SectionTitle title="Page and people">Whether customers can see your page, your package, and who can sign in here.</SectionTitle>
      <PagePanel membership={membership} missing={missingDetails(store, pharmacist, medicineCount).length} always />
      <Facts
        className="mt-8 border-y border-line"
        items={[
          ['Package', TIER_LABELS[p.tier].name],
          p.paidUntil ? ['Paid until', formatDateIN(p.paidUntil)] : ['Price', 'Free'],
          ...(p.ownAddress ? [['Your own address', ownUrl(p.slug).replace(/^https?:\/\//, '')] as [string, string]] : []),
          [p.ownAddress ? 'Address on the QR sign' : 'Web address', publicUrl(p.slug).replace('https://', '')],
          ['Your role', role === 'owner' ? 'Owner' : 'Staff'],
        ]}
      />
      <People pharmacyId={p.id} storeName={p.storeName} me={user.id} viewer={role} people={people} invitations={invitations} />
    </>
  );
}
