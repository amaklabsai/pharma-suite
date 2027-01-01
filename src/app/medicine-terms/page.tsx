import type { Metadata } from 'next';
import Link from 'next/link';
import { MedicineTerms } from '@/components/MedicineTerms';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Terms for medicine suggestions' };

export default function MedicineTermsPage() {
  return (
    <main id="main" className="wrap max-w-3xl! flex-1 py-12 sm:py-16">
      <Link href="/" className="link">
        {BUSINESS.name}
      </Link>
      <h1 className="title mt-4">Terms for medicine suggestions</h1>
      <p className="mb-8 mt-3 text-lg text-muted">For pharmacies that use {BUSINESS.name}. The owner accepts them on the Stock page before any medicine is suggested.</p>
      <MedicineTerms />
    </main>
  );
}
