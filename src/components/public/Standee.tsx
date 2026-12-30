'use client';

import React, { useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { QrCode } from '@/components/QrCode';
import { Field, Note } from '@/components/ui';
import { STATUTORY_HELPLINES } from '@/lib/compliance';
import { NOT_PROVIDED, fullAddress } from '@/lib/disclosures';

/** One A4 page for the billing counter, Hindi first. */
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

      <article className={`print-exact mt-10 flex min-h-[1000px] flex-col rounded-panel border border-line px-6 py-10 text-center [overflow-wrap:anywhere] sm:px-14 print:mt-0 print:min-h-[265mm] print:border-0 print:px-[8mm] print:py-0 ${draft ? 'print:hidden' : ''}`}>
        {isSample && <p className="mb-6 rounded-control bg-ink px-4 py-2 font-medium text-white">Sample. The licence numbers and names are made up.</p>}
        <p className="text-4xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">{s.storeName}</p>
        <p className="mt-2 text-lg text-muted">
          {[s.licenceTitle, fullAddress(s)].filter(Boolean).join(', ')}
        </p>

        <div className="flex flex-1 flex-col items-center justify-center py-10">
          <p lang="hi" className="text-3xl font-semibold leading-snug">
            स्कैन करके दवा का स्टॉक देखें
          </p>
          <p className="mt-1 text-xl text-muted">Scan to check medicine stock, our licence and our pharmacist</p>
          <QrCode value={url} className="mt-8 w-[min(300px,62vw)] print:w-[84mm]" />
          <p className="mt-5 text-lg font-medium">{url.replace(/^https?:\/\//, '')}</p>
        </div>

        <div className="grid gap-x-10 gap-y-6 border-t border-line pt-7 text-left sm:grid-cols-2 print:grid-cols-2">
          <div>
            <p className="text-muted">
              <span lang="hi">दवा लाइसेंस</span> / Drug licence
            </p>
            <p className="font-semibold">Form 20: {s.form20Number || NOT_PROVIDED}</p>
            <p className="font-semibold">Form 21: {s.form21Number || NOT_PROVIDED}</p>
          </div>
          <div>
            <p className="text-muted">
              <span lang="hi">पंजीकृत फार्मासिस्ट</span> / Registered pharmacist
            </p>
            <p className="font-semibold">{p.fullName || NOT_PROVIDED}</p>
            <p className="font-semibold">{p.registrationNumber}</p>
          </div>
          <div>
            <p className="text-muted">
              <span lang="hi">दवा से दुष्प्रभाव हो तो</span> / Side effect from a medicine
            </p>
            <p className="text-2xl font-bold">{STATUTORY_HELPLINES.pvpiPhone}</p>
          </div>
          <div>
            <p className="text-muted">
              <span lang="hi">नशीली दवा की सूचना</span> / Report drug misuse (MANAS)
            </p>
            <p className="text-2xl font-bold">{STATUTORY_HELPLINES.manasPhone}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
