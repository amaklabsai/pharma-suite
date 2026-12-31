'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { useApp } from '@/components/AppProvider';
import { financialYear } from '@/lib/plan-dates';
import type { RxOrderRecord } from '@/lib/types';
import { Memo } from './Memo';

function memoCount(order: RxOrderRecord, orders: RxOrderRecord[]): number {
  const year = financialYear(order.verifiedAt!).label;
  const inYear = orders
    .filter((o) => o.verificationStatus === 'approved' && o.verifiedAt && financialYear(o.verifiedAt).label === year)
    .sort((a, b) => a.verifiedAt!.localeCompare(b.verifiedAt!) || a.id.localeCompare(b.id));
  return inYear.findIndex((o) => o.id === order.id) + 1;
}

/** The memo of an order kept in this browser. */
export function CashMemo({ orderId }: { orderId: string }) {
  const { hydrated, adminAuthenticated, storeProfile, medicines, rxOrders, path } = useApp();
  const o = rxOrders.find((x) => x.id === orderId && x.verificationStatus === 'approved' && x.verifiedAt);

  if (!hydrated) return null;
  if (!adminAuthenticated || !o) {
    return (
      <section className="wrap max-w-md! py-24">
        <h1 className="title">{adminAuthenticated ? 'No cash memo for this order' : 'Sign in to see this memo'}</h1>
        <p className="mt-3 text-muted">A memo is made once the pharmacist approves an order.</p>
        <Link href="/dashboard#prescriptions" className="btn btn-primary mt-6">
          Go to prescriptions
        </Link>
      </section>
    );
  }

  const items = o.items.map((i) => {
    const m = medicines.find((x) => x.id === i.medicineId);
    return { ...i, gstRate: m?.gstRate ?? null, hsnCode: m?.hsnCode ?? '' };
  });
  return (
    <div className="wrap max-w-[860px]! pb-24 pt-8 print:p-0">
      <Memo
        order={{ ...o, items }}
        count={memoCount(o, rxOrders)}
        store={storeProfile}
        back={{ href: path('/dashboard#prescriptions'), label: 'Prescriptions' }}
        stockHref={path('/dashboard#stock')}
      />
    </div>
  );
}
