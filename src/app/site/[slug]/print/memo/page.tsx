import type { Metadata } from 'next';
import { CashMemo } from '@/components/dashboard/CashMemo';

export const metadata: Metadata = { title: 'Cash memo', robots: { index: false } };

export default async function MemoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { order } = await searchParams;
  return <CashMemo orderId={typeof order === 'string' ? order : ''} />;
}
