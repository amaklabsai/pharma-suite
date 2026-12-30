import type { Metadata } from 'next';
import { InquiryForm } from '@/components/public/InquiryForm';

export const metadata: Metadata = { title: 'Ask a question | Kashi Medicos' };

export default async function InquiryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { about, topic } = await searchParams;
  return (
    <InquiryForm
      about={typeof about === 'string' ? about.slice(0, 200) : ''}
      initialTopic={topic === 'complaint' ? 'complaint' : 'availability'}
    />
  );
}
