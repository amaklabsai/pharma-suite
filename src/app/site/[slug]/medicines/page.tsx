import type { Metadata } from 'next';
import { MedicineFinder } from '@/components/public/MedicineFinder';

export const metadata: Metadata = {
  title: 'Medicines and prices',
};

export default async function MedicinesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.slice(0, 100) : '';
  return <MedicineFinder key={query} initialQuery={query} />;
}
