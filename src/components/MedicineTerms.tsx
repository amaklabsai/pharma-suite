import React from 'react';
import { SNOMED_NOTICE, TERMS } from '@/lib/medicine-terms';

/** The sub-licence in full, with the notice that SNOMED International asks for. */
export function MedicineTerms() {
  return (
    <div className="space-y-5">
      {TERMS.map(({ title, text }) => (
        <section key={title}>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-0.5 text-muted">{text}</p>
        </section>
      ))}
      <p className="border-t border-line pt-5 text-[0.9375rem] text-muted">{SNOMED_NOTICE}</p>
    </div>
  );
}
