import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { LockedSection } from '@/components/account/LockedSection';
import { PharmacyQuestions } from '@/components/account/PharmacyQuestions';
import { getWaiting, openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Questions' };

export default async function QuestionsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/questions');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy } = membership;
  const { questions } = await getWaiting(pharmacy.id, pharmacy.tier);
  return questions ? <PharmacyQuestions pharmacyId={pharmacy.id} /> : <LockedSection section="inquiries" storeName={pharmacy.storeName} />;
}
