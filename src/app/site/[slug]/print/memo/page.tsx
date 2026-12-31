import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CashMemo } from '@/components/dashboard/CashMemo';
import { getPublicPharmacy } from '@/lib/public-pharmacy';

export const metadata: Metadata = { title: 'Cash memo', robots: { index: false } };

export default async function MemoPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  if (await getPublicPharmacy(slug)) redirect(`/pharmacies/${slug}`);
  const { order } = await searchParams;
  return <CashMemo orderId={typeof order === 'string' ? order : ''} />;
}
