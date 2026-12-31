'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from '@phosphor-icons/react';
import { CounterQrView } from '@/components/dashboard/CounterQrView';
import { CounterSign } from '@/components/dashboard/CounterSign';
import { Note } from '@/components/ui';
import type { PharmacistDetails, StoreDetails } from '@/lib/details';

/** Before the page is live the code would lead a customer nowhere, so it can't be downloaded or printed. */
export function PharmacyQr({ url, home, live }: { url: string; home: string; live: boolean }) {
  return (
    <CounterQrView url={url} downloads={live} note="This address is yours for good, so a printed code keeps working.">
      {live ? (
        <>
          <Link href={`${home}/qr/sign`} className="btn btn-primary">
            <Printer size={20} aria-hidden="true" /> Open the A4 sign
          </Link>
          <p className="mt-4 text-muted">Print a new sign if your licence numbers, address or pharmacist change. The code stays the same.</p>
        </>
      ) : (
        <Note tone="warn">
          <p className="font-semibold">You can print the sign once your page is live</p>
          <p>Until then a customer who scans the code finds no page.</p>
        </Note>
      )}
    </CounterQrView>
  );
}

export function PharmacySign({ url, home, store, pharmacist }: { url: string; home: string; store: StoreDetails; pharmacist: PharmacistDetails }) {
  return (
    <div className="mx-auto max-w-[800px]">
      <div className="no-print">
        <Link href={`${home}/qr`} className="btn btn-text -ml-2.5">
          <ArrowLeft size={18} aria-hidden="true" /> Counter QR
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="title">Counter QR sign</h1>
            <p className="mt-2 text-muted">Print on A4 and keep it where customers pay. Scan the paper with a phone before you put it up.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={20} aria-hidden="true" /> Print
          </button>
        </div>
      </div>
      <CounterSign store={store} pharmacist={pharmacist} url={url} />
    </div>
  );
}
