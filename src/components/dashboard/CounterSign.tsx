import React from 'react';
import { QrCode } from '@/components/QrCode';
import { cx } from '@/components/ui';
import { STATUTORY_HELPLINES } from '@/lib/compliance';
import type { PharmacistDetails, StoreDetails } from '@/lib/details';
import { NOT_PROVIDED, fullAddress } from '@/lib/disclosures';

interface Props {
  store: StoreDetails;
  pharmacist: PharmacistDetails;
  /** What the code opens. */
  url: string;
  sample?: boolean;
  /** Not finished, so it stays off the paper. */
  draft?: boolean;
}

/** One A4 page for the billing counter, Hindi first. */
export function CounterSign({ store: s, pharmacist: p, url, sample, draft }: Props) {
  return (
    <article
      className={cx(
        'print-exact mt-10 flex min-h-[1000px] flex-col rounded-panel border border-line px-6 py-10 text-center [overflow-wrap:anywhere] sm:px-14 print:mt-0 print:min-h-[265mm] print:border-0 print:px-[8mm] print:py-0',
        draft && 'print:hidden'
      )}
    >
      {sample && <p className="mb-6 rounded-control bg-ink px-4 py-2 font-medium text-white">Sample. The licence numbers and names are made up.</p>}
      <p className="text-4xl font-bold leading-tight tracking-[-0.02em] sm:text-5xl">{s.storeName}</p>
      <p className="mt-2 text-lg text-muted">{[s.licenceTitle, fullAddress(s)].filter(Boolean).join(', ')}</p>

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
        {/* A Drugstore licence is the kind that has no registered pharmacist. */}
        {(p.fullName || s.licenceTitle !== 'Drugstore') && (
          <div>
            <p className="text-muted">
              <span lang="hi">पंजीकृत फार्मासिस्ट</span> / Registered pharmacist
            </p>
            <p className="font-semibold">{p.fullName || NOT_PROVIDED}</p>
            <p className="font-semibold">{p.registrationNumber}</p>
          </div>
        )}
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
  );
}
