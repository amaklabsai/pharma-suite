import type { Metadata } from 'next';
import Link from 'next/link';
import { MedicineListUpload } from '@/components/admin/MedicineListUpload';
import { SublicenceRegister } from '@/components/admin/SublicenceRegister';
import { Facts } from '@/components/ui';
import { getMedicineList, getRegister, requireAdmin } from '@/lib/admin';
import { formatCount, formatDateIN } from '@/lib/compliance';
import { toIndianDate } from '@/lib/plan-dates';

export const metadata: Metadata = { title: 'Medicine list' };

export default async function MedicineListPage() {
  await requireAdmin('/admin/medicine-list');
  const [current, register] = await Promise.all([getMedicineList(), getRegister()]);
  return (
    <div className="max-w-2xl">
      <Link href="/admin" className="link">
        All pharmacies
      </Link>
      <h1 className="title mt-4">Medicine list</h1>
      <p className="mt-3 text-lg text-muted">
        Suggests medicines when a pharmacy types a brand name, and fills in the salt, company, form and strength. All pharmacies share it.
      </p>
      {current ? (
        <Facts
          className="mt-6 border-y border-line"
          items={[
            ['Medicines', formatCount(current.entries)],
            ['Up to', formatDateIN(current.source_day)],
            ['Added here', formatDateIN(toIndianDate(current.ready_at))],
          ]}
        />
      ) : (
        <p className="mt-6 font-medium">There is no list yet, so nothing is suggested.</p>
      )}

      <h2 className="heading mt-12">{current ? 'Replace it with a newer one' : 'Add the list'}</h2>
      <p className="mt-1 text-muted">
        Download the Flat Files Package of Common Drug Codes for India from the{' '}
        <a href="https://www.nrces.in/services/national-releases" target="_blank" rel="noreferrer" className="link">
          government’s releases page
        </a>
        .
      </p>
      <MedicineListUpload current={current?.entries ?? 0} />

      <h2 className="heading mt-12">Pharmacies with a sub-licence</h2>
      <p className="mt-1 text-muted">
        A pharmacy gets suggestions once its owner accepts{' '}
        <Link href="/medicine-terms" className="link">
          the terms
        </Link>
        . Keep your own licence active, and report this list every year at{' '}
        <a href="https://mlds.ihtsdotools.org/#/landing/IN?lang=en" target="_blank" rel="noreferrer" className="link">
          SNOMED’s licence site
        </a>
        .
      </p>
      <SublicenceRegister rows={register} listDay={current?.source_day ?? ''} />

      <p className="mt-12 text-[0.9375rem] text-muted">
        Common Drug Codes for India is made by C-DAC, Pune, and shared under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="link">
          CC BY 4.0
        </a>{' '}
        for use within India. We shorten its salt and form names. It contains terms from SNOMED CT, which has its own licence.
      </p>
    </div>
  );
}
