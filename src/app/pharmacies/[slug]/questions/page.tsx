import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyQuestions } from '@/components/account/PharmacyQuestions';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Questions' };

export default async function QuestionsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/questions');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy } = membership;
  return (
    <PharmacyShell pharmacy={pharmacy}>
      <PharmacyQuestions pharmacyId={pharmacy.id} />
    </PharmacyShell>
  );
}
