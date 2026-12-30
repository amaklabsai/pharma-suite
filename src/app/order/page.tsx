import type { Metadata } from 'next';
import { OrderForm } from '@/components/public/OrderForm';

export const metadata: Metadata = { title: 'Home delivery | Kashi Medicos' };

export default async function OrderPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { add } = await searchParams;
  return <OrderForm addId={typeof add === 'string' ? add : null} />;
}
