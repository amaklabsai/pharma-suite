'use client';

import React, { useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { CounterSign } from '@/components/dashboard/CounterSign';
import { Field, Note } from '@/components/ui';

/** The counter sign of a pharmacy kept in this browser. A live one is printed from its own dashboard, where the address is fixed. */
export function Standee() {
  const { storeProfile: s, pharmacistProfile: p, isSample, missing } = useApp();
  const [override, setOverride] = useState<string | null>(null);
  const url = override ?? s.siteUrl;
  // A printed sign can't be corrected later, so a draft can't be printed.
  const draft = !isSample && missing.length > 0;

  return (
    <div className="wrap max-w-[840px]! pb-24 pt-8 print:p-0">
      <div className="no-print">
        <Link href="/" className="btn btn-text -ml-2.5">
          <ArrowLeft size={18} aria-hidden="true" /> Website
        </Link>
        <h1 className="title mt-3">Counter QR sign</h1>
        <p className="mt-2 text-muted">Print on A4 and keep it where customers pay.</p>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <Field label="Website address" className="flex-1 basis-72">
            {(f) => <input {...f} type="url" className="input" maxLength={300} value={url} onChange={(e) => setOverride(e.target.value)} />}
          </Field>
          <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={draft || !url.trim()}>
            <Printer size={20} aria-hidden="true" /> Print
          </button>
        </div>
        {draft && (
          <Note tone="warn" className="mt-5">
            <p className="font-semibold">You can print this once the page is complete</p>
            <p>Still missing: {missing.map((g) => g.label).join(', ')}.</p>
          </Note>
        )}
      </div>
      <CounterSign store={s} pharmacist={p} url={url} sample={isSample} draft={draft} />
    </div>
  );
}
