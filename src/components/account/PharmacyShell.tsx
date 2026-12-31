import React from 'react';
import type { Membership } from '@/lib/access';
import { getWaiting } from '@/lib/pharmacy';
import { PageStatus } from './PageStatus';
import { PharmacyNav } from './PharmacyNav';

/** The name, status and tabs above every page of one pharmacy. */
export async function PharmacyShell({ pharmacy: p, children }: { pharmacy: Membership['pharmacy']; children: React.ReactNode }) {
  const { questions, orders } = await getWaiting(p.id, p.tier);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 text-[1.1875rem] font-bold tracking-[-0.015em] [overflow-wrap:anywhere]">{p.storeName}</p>
        <PageStatus status={p.status} className="text-[0.9375rem]" />
      </div>
      <PharmacyNav slug={p.slug} questions={questions?.new} orders={orders?.new} />
      {children}
    </>
  );
}
