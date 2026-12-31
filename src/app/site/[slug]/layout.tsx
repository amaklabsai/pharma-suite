import type { Metadata } from 'next';
import { StoreShell } from '@/components/StoreShell';
import { getPublicPharmacy, getPublicStock } from '@/lib/public-pharmacy';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const live = await getPublicPharmacy((await params).slug);
  return live ? { title: { template: `%s | ${live.store.storeName}`, default: live.store.storeName } } : {};
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const live = await getPublicPharmacy(slug);
  // The stock is not awaited, so a long list doesn't hold back the rest of the page.
  return (
    <StoreShell slug={slug} live={live && { ...live, stock: getPublicStock(live) }}>
      {children}
    </StoreShell>
  );
}
