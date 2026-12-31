import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyQr } from '@/components/account/PharmacyQr';
import { publicUrl } from '@/lib/business';
import { openPharmacy } from '@/lib/pharmacy';

export const metadata: Metadata = { title: 'Counter QR' };

export default async function QrPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/qr');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy: p } = membership;
  return <PharmacyQr url={publicUrl(p.slug)} home={`/pharmacies/${p.slug}`} live={p.status === 'live'} />;
}
