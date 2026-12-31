import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { ActivityView } from '@/components/dashboard/ActivityView';
import { ACTIVITY_SHOWN, getActivity } from '@/lib/activity';
import { openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Activity' };

export default async function ActivityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/activity');
  if (!membership) return <NoAccess email={user.email} />;

  const items = await getActivity(membership.pharmacy.id);
  return (
    <ActivityView items={items}>
      Who changed what, newest first. Nobody can edit this record.{items.length === ACTIVITY_SHOWN && ` These are the latest ${ACTIVITY_SHOWN}. Older ones are kept too.`}
    </ActivityView>
  );
}
