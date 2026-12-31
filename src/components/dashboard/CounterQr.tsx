'use client';

import React from 'react';
import { Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { StoreLink as Link } from '@/components/StoreLink';
import { CounterQrView } from './CounterQrView';

export function CounterQr() {
  const { storeProfile: s } = useApp();
  return (
    <CounterQrView
      url={s.siteUrl}
      note={
        <>
          Change the address in{' '}
          <a className="link" href="#store">
            Store and licence
          </a>
          .
        </>
      }
    >
      <Link href="/print/qr-standee" className="btn btn-primary">
        <Printer size={20} aria-hidden="true" /> Open the A4 sign
      </Link>
    </CounterQrView>
  );
}
