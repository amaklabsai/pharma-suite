'use client';

import React from 'react';
import { QrCode } from '@/components/QrCode';
import { SectionTitle } from '@/components/SectionTitle';

/** `note` says where the address comes from. The printed sign, or why it can't be printed yet, goes last. */
export function CounterQrView({ url, note, downloads = true, children }: { url: string; note: React.ReactNode; downloads?: boolean; children: React.ReactNode }) {
  return (
    <>
      <SectionTitle title="Counter QR">Customers scan it to see your licence, pharmacist and stock.</SectionTitle>
      <div className="mt-8 flex flex-wrap items-start gap-x-14 gap-y-10">
        <QrCode value={url} className="w-60" downloads={downloads} />
        <div className="max-w-md flex-1 basis-72">
          <p className="text-muted">The code opens</p>
          <p className="heading font-semibold [overflow-wrap:anywhere]">{url.replace(/^https?:\/\//, '') || 'No website address yet'}</p>
          <p className="mt-2 text-muted">{note}</p>
          <p className="mt-6">The printed sign is in Hindi and English. It carries your licence numbers and the two helplines the regulator asks for.</p>
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </>
  );
}
