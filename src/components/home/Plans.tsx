'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check } from '@phosphor-icons/react';
import { Segmented } from '@/components/ui';
import { askHref } from '@/lib/business';
import { TIER_LABELS } from '@/lib/compliance';
import { PLANS, inRupees, type Prices } from '@/lib/plans';

export function Plans({ prices }: { prices: Prices }) {
  const costs = {
    starter: null,
    growth: { month: prices.growthMonth, year: prices.growthYear },
    pro: { month: prices.proMonth, year: prices.proYear },
  };
  const [paid, setPaid] = useState<'year' | 'month'>('year');

  return (
    <section id="plans" className="wrap mt-20 sm:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h2 className="title">Plans and prices</h2>
          <p className="mt-2 text-lg text-muted">For one licensed store. Each plan includes everything in the one above it.</p>
        </div>
        <Segmented
          label="How you pay"
          value={paid}
          onChange={setPaid}
          options={[
            { value: 'year', label: 'Yearly' },
            { value: 'month', label: 'Monthly' },
          ]}
        />
      </div>

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {PLANS.map((p) => {
          const { name } = TIER_LABELS[p.tier];
          const cost = costs[p.tier];
          const less = cost ? cost.month * 12 - cost.year : 0;
          const ask = askHref(`Hello, I would like the ${name} plan for my pharmacy, paid ${paid === 'year' ? 'yearly' : 'monthly'}.`);
          return (
            <li key={p.tier} className="grid gap-x-12 gap-y-6 py-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,0.75fr)]">
              <div>
                <h3 className="text-[1.625rem] font-semibold leading-tight tracking-[-0.018em]">{name}</h3>
                <p className="mt-2 max-w-[26em] text-muted">{p.who}</p>
              </div>
              <ul className="order-last space-y-2.5 lg:order-none">
                {p.adds.map((a) => (
                  <li key={a} className="flex gap-3">
                    <Check size={20} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-blue" />
                    <span className="min-w-0">{a}</span>
                  </li>
                ))}
              </ul>
              <div className="lg:text-right">
                <p>
                  <span className="text-[2.25rem] font-semibold leading-none tracking-[-0.03em] tabular-nums">{cost ? inRupees(cost[paid]) : 'Free'}</span>{' '}
                  {cost && <span className="ml-1 text-muted">a {paid}</span>}
                </p>
                {cost && less > 0 && (
                  <p className="mt-2 text-muted">{paid === 'year' ? `${inRupees(less)} less than paying monthly` : `${inRupees(cost.year)} if you pay yearly`}</p>
                )}
                {!cost ? (
                  <Link href="/pharmacies/new" className="btn btn-primary mt-5">
                    Start free
                  </Link>
                ) : (
                  ask && (
                    <a href={ask} className="btn btn-soft mt-5">
                      Ask about {name}
                    </a>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <dl className="mt-8 grid gap-x-20 gap-y-6 sm:grid-cols-2">
        <div>
          <dt className="font-semibold">More than one store?</dt>
          <dd className="mt-1 text-muted">
            Each licensed store has its own page and plan.
            {prices.extraStoreDiscount > 0 && ` On Growth and Pro, every store after the first costs ${prices.extraStoreDiscount}% less.`}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Want us to set it up?</dt>
          <dd className="mt-1 text-muted">
            {prices.setupFee > 0 ? `For ${inRupees(prices.setupFee)}, paid once, we` : 'We'} enter your details and prepare your first stock file{prices.setupFee === 0 && ', free of charge'}.
          </dd>
        </div>
      </dl>
    </section>
  );
}
