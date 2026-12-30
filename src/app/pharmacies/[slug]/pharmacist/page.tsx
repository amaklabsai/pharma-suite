import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { PharmacistDetailsForm } from '@/components/account/DetailsForms';
import { whyLocked } from '@/lib/locked';
import { getDetails, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Pharmacist' };

export default async function PharmacistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/pharmacist');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacist, photoPath } = await getDetails(membership.pharmacy.id);
  return (
    <PharmacyShell pharmacy={membership.pharmacy}>
      <PharmacistDetailsForm pharmacyId={membership.pharmacy.id} saved={pharmacist} photoPath={photoPath} locked={whyLocked(membership)} />
    </PharmacyShell>
  );
}
