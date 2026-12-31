import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { getPublicPharmacy } from '@/lib/public-pharmacy';

export const metadata: Metadata = { title: 'Store dashboard', robots: { index: false } };

export default async function DashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // This dashboard works on the browser's own copy. A live pharmacy has the real one.
  if (await getPublicPharmacy(slug)) redirect(`/pharmacies/${slug}`);
  return <Dashboard />;
}
