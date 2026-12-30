'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react';
import { BlisterStrip } from '@/components/public/BlisterStrip';
import { Status } from '@/components/ui';
import { countLabel } from '@/lib/compliance';
import { SAMPLE_SLUG, listStores } from '@/lib/data/adapter';
import { missingDetails } from '@/lib/disclosures';

const STEPS = [
  ['Copy your details from the licence', 'Anything you leave blank shows as “Not provided”. We never fill it in for you.'],
  ['Import your stock each week', 'Use a CSV file or add medicines by hand. Someone at the store confirms the list by name.'],
  ['Print the counter sign', 'An A4 page in Hindi and English. It unlocks once nothing is missing.'],
];

export function Home() {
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

  return (
    <main id="main" className="flex-1 pb-20">
      <section className="relative bg-blue text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="wrap relative h-full">
            <BlisterStrip className="hero-strip" />
          </div>
        </div>
        <div className="wrap pointer-events-none relative z-10 pb-[270px] pt-12 sm:pt-16 lg:flex lg:min-h-[min(680px,100dvh)] lg:items-center lg:py-20">
          <div className="pointer-events-auto max-w-[620px] lg:w-1/2 lg:max-w-[560px]">
            <h1 className="hero-title">Show your licence, pharmacist and stock online</h1>
            <p className="mt-5 max-w-[34em] text-lg leading-normal text-white/90 sm:text-xl">
              A public page for retail pharmacies in Uttar Pradesh. Customers scan the sign at your counter and see what you have.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/start" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                Set up your pharmacy
              </Link>
              <Link href={`/site/${SAMPLE_SLUG}`} className="btn bg-white/12 text-white hover:bg-white/20">
                See a sample
              </Link>
              <Link href="/signin" className="btn text-white hover:bg-white/12">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {stores.length > 0 && (
        <section className="wrap mt-20">
          <h2 className="title">Your pharmacies</h2>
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
      )}

      <section className="wrap mt-20 grid gap-x-20 gap-y-8 sm:mt-28 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
        <h2 className="title">How it works</h2>
        <ol className="divide-y divide-line border-y border-line">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-6 py-6">
              <span aria-hidden="true" className="w-7 shrink-0 text-[2rem] font-semibold leading-none text-blue">
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="heading">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
