import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { StoreShell } from '@/components/StoreShell';
import { APP_URL, ownUrl } from '@/lib/business';
import { getPublicPharmacy, getPublicStock } from '@/lib/public-pharmacy';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const live = await getPublicPharmacy((await params).slug);
  return live ? { title: { template: `%s | ${live.store.storeName}`, default: live.store.storeName } } : {};
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [live, host] = await Promise.all([getPublicPharmacy(slug), headers().then((h) => h.get('host'))]);
  // Compared as text: the slug can be anything a visitor types.
  const own = ownUrl(slug).endsWith(`://${host}`);
  // Switched off, a plan that ended, or nobody's address: the usual one knows what to say.
  if (own && !live?.ownAddress) redirect(`${APP_URL}/site/${slug}`);
  // The stock is not awaited, so a long list doesn't hold back the rest of the page.
  return (
    <StoreShell slug={slug} own={own} live={live && { ...live, stock: getPublicStock(live) }}>
      {children}
    </StoreShell>
  );
}
