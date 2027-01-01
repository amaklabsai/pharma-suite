import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { StoreShell } from '@/components/StoreShell';
import { APP_URL, ownUrl } from '@/lib/business';
import { getPublicPharmacy, getPublicStock } from '@/lib/public-pharmacy';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const live = await getPublicPharmacy((await params).slug);
  // The sample, a draft kept in someone's browser, or no pharmacy at all.
  if (!live) return { description: 'A pharmacy’s medicine list with prices, its drug licence and its registered pharmacist.' };
  const { storeName } = live.store;
  return {
    title: { template: `%s | ${storeName}`, default: storeName },
    description: `Check which medicines ${storeName} has in stock, with prices, its drug licence and its pharmacist.`,
    // What a shared link shows. Each page's own title goes with it.
    openGraph: { type: 'website', siteName: storeName, locale: 'en_IN' },
  };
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
