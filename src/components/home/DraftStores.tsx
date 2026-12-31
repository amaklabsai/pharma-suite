'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react';
import { Status } from '@/components/ui';
import { countLabel } from '@/lib/compliance';
import { listStores } from '@/lib/data/adapter';
import { missingDetails } from '@/lib/disclosures';

/** Pharmacies someone tried out in this browser. */
export function DraftStores() {
  const [stores, setStores] = useState<{ slug: string; name: string; gaps: number }[]>([]);

  useEffect(() => {
    setStores(
      listStores().map(({ slug, state }) => ({
        slug,
        name: state.storeProfile.storeName,
        gaps: missingDetails(state.storeProfile, state.pharmacistProfile, state.medicines.length).length,
      }))
    );
  }, []);

  if (stores.length === 0) return null;
  return (
    <section className="wrap mt-20 sm:mt-28">
      <h2 className="title">Pharmacies you tried out</h2>
      <p className="mt-2 text-lg text-muted">Saved in this browser only.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {stores.map((s) => (
          <li key={s.slug}>
            <Link href={`/site/${s.slug}/dashboard`} className="group flex items-center gap-4 py-4">
              <span className="min-w-0 flex-1 leading-snug [overflow-wrap:anywhere]">
                <span className="block text-[1.0625rem] font-semibold">{s.name}</span>
                <Status tone={s.gaps > 0 ? 'warn' : 'ok'} className="text-[0.9375rem]">
                  {s.gaps > 0 ? `Draft, ${countLabel(s.gaps, 'detail')} missing` : 'Complete'}
                </Status>
              </span>
              <CaretRight size={18} aria-hidden="true" className="shrink-0 text-edge transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
