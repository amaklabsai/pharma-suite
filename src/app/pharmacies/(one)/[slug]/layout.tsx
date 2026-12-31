import { PageStatus } from '@/components/account/PageStatus';
import { PharmacyFrame } from '@/components/account/PharmacyFrame';
import { PlainFrame } from '@/components/account/PlainFrame';
import { getMembership, getUser } from '@/lib/access';
import { TIER_LABELS } from '@/lib/compliance';
import { getWaiting } from '@/lib/pharmacy';

export default async function PharmacyLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  // This only draws the menu. Each page checks access itself, because a layout is not drawn again on every move between pages.
  const [user, membership] = await Promise.all([getUser(), getMembership((await params).slug)]);
  if (!user || !membership) return <PlainFrame>{children}</PlainFrame>;

  const { pharmacy: p, name } = membership;
  const { questions, orders } = await getWaiting(p.id, p.tier);
  return (
    <PharmacyFrame
      pharmacyId={p.id}
      slug={p.slug}
      name={p.storeName}
      live={p.status === 'live'}
      status={<PageStatus status={p.status} />}
      packageName={TIER_LABELS[p.tier].name}
      person={{ name, email: user.email }}
      waiting={{ questions: questions?.new ?? 0, orders: orders?.new ?? 0 }}
      drawnAt={Date.now()}
    >
      {children}
    </PharmacyFrame>
  );
}
