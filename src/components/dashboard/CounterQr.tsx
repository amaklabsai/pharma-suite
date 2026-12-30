'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { QrCode } from '@/components/QrCode';
import { SectionTitle } from '@/components/SectionTitle';

export function CounterQr() {
  const { storeProfile: s } = useApp();
  return (
    <>
      <SectionTitle title="Counter QR">Customers scan it to see your licence, pharmacist and stock.</SectionTitle>
      <div className="mt-8 flex flex-wrap items-start gap-x-14 gap-y-10">
        <QrCode value={s.siteUrl} className="w-60" downloads />
        <div className="max-w-md flex-1 basis-72">
          <p className="text-muted">The code opens</p>
          <p className="heading font-semibold [overflow-wrap:anywhere]">{s.siteUrl || 'No website address yet'}</p>
          <p className="mt-2 text-muted">
            Change the address in{' '}
            <a className="link" href="#store">
              Store and licence
            </a>
            .
          </p>
          <p className="mt-6">The printed sign is in Hindi and English. It carries your licence numbers and the two helplines the regulator asks for.</p>
          <Link href="/print/qr-standee" className="btn btn-primary mt-5">
            <Printer size={20} aria-hidden="true" /> Open the A4 sign
          </Link>
        </div>
      </div>
    </>
  );
}
