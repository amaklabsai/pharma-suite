'use client';

import React from 'react';
import { save } from '@/components/QrCode';
import { countLabel } from '@/lib/compliance';
import { registerCsv, type RegisterRow } from '@/lib/medicine-terms';
import { indianDate } from '@/lib/plan-dates';

/** Who holds a sub-licence, to download for SNOMED's yearly usage report. */
export function SublicenceRegister({ rows, listDay }: { rows: RegisterRow[]; listDay: string }) {
  const pharmacies = new Set(rows.map((r) => r.web)).size;
  if (pharmacies === 0) return <p className="mt-4 font-medium">No pharmacy has accepted the terms yet.</p>;

  const download = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF', registerCsv(rows, listDay)], { type: 'text/csv;charset=utf-8' }));
    save(url, `snomed-register-${indianDate()}.csv`);
    URL.revokeObjectURL(url);
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
      <p className="font-medium">{countLabel(pharmacies, 'pharmacy', 'pharmacies')} accepted the terms</p>
      <button type="button" className="btn btn-soft" onClick={download}>
        Download the register
      </button>
    </div>
  );
}
