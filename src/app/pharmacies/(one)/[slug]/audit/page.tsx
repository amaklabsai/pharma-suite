import type { Metadata } from 'next';
import { LockedSection } from '@/components/account/LockedSection';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyAudit } from '@/components/account/PharmacyAudit';
import { hasTier } from '@/lib/compliance';
import { whyLocked } from '@/lib/locked';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Yearly audit' };

export default async function AuditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/audit');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p } = membership;
  if (!hasTier(p.tier, 'pro')) return <LockedSection section="audit" storeName={p.storeName} />;
  const { audit } = await getDetails(p.id);
  return <PharmacyAudit pharmacyId={p.id} home={`/pharmacies/${p.slug}`} saved={audit.checks} signedAt={audit.signedAt} locked={whyLocked(membership)} />;
}
