'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PageStatus } from '@/components/account/PageStatus';
import { Empty, Field, Segmented, Status } from '@/components/ui';
import type { AdminRow } from '@/lib/admin';
import { TIER_LABELS, countLabel, formatDateIN } from '@/lib/compliance';
import { usePaged } from '@/lib/use-paged';

type Filter = 'all' | 'check' | 'renew' | 'live' | 'draft' | 'suspended';

/** Long enough to phone the owner and collect a payment. */
const RENEW_WITHIN_DAYS = 14;

const FILTERS: { value: Filter; label: string; test: (r: AdminRow) => boolean }[] = [
  { value: 'all', label: 'All', test: () => true },
  { value: 'check', label: 'To check', test: (r) => r.toCheck },
  { value: 'renew', label: 'Renewal due', test: (r) => r.daysLeft === null || r.daysLeft <= RENEW_WITHIN_DAYS },
  { value: 'live', label: 'Live', test: (r) => r.page === 'live' },
  { value: 'draft', label: 'Draft', test: (r) => r.page === 'draft' || r.page === 'waiting' },
  { value: 'suspended', label: 'Taken down', test: (r) => r.page === 'suspended' },
];

const owner = (r: AdminRow) =>
  r.owners.length > 0 ? r.owners.join(', ') : r.invited.length > 0 ? `${r.invited.join(', ')}, not joined yet` : 'No owner';

function planText({ daysLeft, paidUntil }: AdminRow) {
  if (!paidUntil) return 'Free';
  if (daysLeft === null) return `Ended ${formatDateIN(paidUntil)}`;
  if (daysLeft === 0) return 'Ends today';
  return daysLeft <= RENEW_WITHIN_DAYS ? `${countLabel(daysLeft, 'day')} left` : `Until ${formatDateIN(paidUntil)}`;
}

export function PharmacyList({ rows }: { rows: AdminRow[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = rows
    .filter(FILTERS.find((f) => f.value === filter)!.test)
    .filter((r) => {
      const text = [r.storeName, r.slug, r.district, ...r.owners, ...r.invited].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    });
  // The one that ended longest ago comes first when chasing renewals.
  if (filter === 'renew') found.sort((a, b) => a.paidUntil.localeCompare(b.paidUntil));
  const { visible, remaining, showMore } = usePaged(found, `${filter} ${query}`);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <Field label="Search" className="w-full max-w-sm">
          {(p) => (
            <input {...p} type="search" className="input" placeholder="Name, address, district or owner" value={query} onChange={(e) => setQuery(e.target.value)} />
          )}
        </Field>
        <Segmented<Filter>
          label="Show"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({ value: f.value, label: `${f.label} (${rows.filter(f.test).length})` }))}
        />
      </div>
      <div className="mt-6">
        {found.length === 0 ? (
          <Empty title="No pharmacies found">{query ? 'Try fewer words, or show all.' : undefined}</Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/${r.slug}`}
                  className="group grid gap-x-8 gap-y-1 py-4 leading-snug [overflow-wrap:anywhere] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_170px] md:items-center"
                >
                  <span className="min-w-0">
                    <span className="block text-[1.0625rem] font-semibold group-hover:underline">{r.storeName}</span>
                    <span className="block text-muted">{owner(r)}</span>
                  </span>
                  <span className="flex flex-col items-start text-[0.9375rem]">
                    <PageStatus status={r.page} />
                    {r.toCheck && r.page !== 'waiting' && <Status tone="blue">Details changed, check again</Status>}
                  </span>
                  <span className="flex flex-wrap gap-x-3 md:block md:text-right">
                    <span className="font-medium md:block">{TIER_LABELS[r.tier].name}</span>
                    <span className={r.daysLeft === null ? 'font-medium text-bad' : 'text-muted'}>{planText(r)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="sr-only">
          {countLabel(found.length, 'pharmacy', 'pharmacies')} found
        </p>
        {remaining > 0 && (
          <button type="button" className="btn btn-soft mt-6" onClick={showMore}>
            Show more ({remaining} left)
          </button>
        )}
      </div>
    </>
  );
}
