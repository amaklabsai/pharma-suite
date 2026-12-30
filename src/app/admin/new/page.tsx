import type { Metadata } from 'next';
import { CreatePharmacy } from '@/components/admin/CreatePharmacy';
import { requireAdmin } from '@/lib/admin';
import { indianDate } from '@/lib/plan-dates';

export const metadata: Metadata = { title: 'Create a pharmacy' };

export default async function NewPharmacyPage() {
  await requireAdmin('/admin/new');
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="title">Create a pharmacy</h1>
      <p className="mt-3 text-lg text-muted">One for each licensed shop. The owner fills in the licence, pharmacist and stock after joining.</p>
      <CreatePharmacy today={indianDate()} />
    </div>
  );
}
