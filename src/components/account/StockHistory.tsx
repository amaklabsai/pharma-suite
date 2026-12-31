'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DownloadSimple, Printer } from '@phosphor-icons/react';
import { save } from '@/components/QrCode';
import { SectionTitle } from '@/components/SectionTitle';
import { Empty, Status, useToast } from '@/components/ui';
import { countLabel, formatDateTimeIST } from '@/lib/compliance';
import { toCsv } from '@/lib/csv';
import { toIndianDate } from '@/lib/plan-dates';
import type { StockUpdate } from '@/lib/stock-history';
import { browserClient } from '@/lib/supabase/browser';

const WEEK = 7;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(toIndianDate(to)) - Date.parse(toIndianDate(from))) / 86400000);

function whatChanged(u: StockUpdate): string {
  const parts = [
    u.added > 0 && `${u.added.toLocaleString('en-IN')} added`,
    u.updated > 0 && `${u.updated.toLocaleString('en-IN')} changed`,
    u.sold_out > 0 && `${u.sold_out.toLocaleString('en-IN')} of them now out of stock`,
    u.removed > 0 && `${u.removed.toLocaleString('en-IN')} removed`,
    u.left_out > 0 && `${countLabel(u.left_out, 'row')} left out`,
  ];
  return parts.filter(Boolean).join(', ');
}

export function StockHistory({ updates, full, slug, licence }: { updates: StockUpdate[]; full: boolean; slug: string; licence: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(0);
  const checks = updates.filter((u) => u.kind === 'check');
  // Newest first, so the check before this one comes after it.
  const gap = (u: StockUpdate) => {
    const before = checks[checks.indexOf(u) + 1];
    return before ? daysBetween(before.created_at, u.created_at) : 0;
  };

  const download = async (u: StockUpdate) => {
    setBusy(u.id);
    const { data, error } = await browserClient().from('stock_updates').select('list').eq('id', u.id).maybeSingle();
    setBusy(0);
    if (error || !data?.list) return toast('We couldn’t get that list. Reload the page and try again.', undefined, true);
    const rows = [['Code', 'Medicine', 'Stock status', 'Quantity', 'MRP', 'Selling price'], ...(data.list as (string | number | null)[][])];
    const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    save(url, `stock-${slug}-${toIndianDate(u.created_at)}.csv`);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Link href={`/pharmacies/${slug}/stock`} className="no-print link">
        Stock
      </Link>
      <div className="mt-4">
        <SectionTitle
          title="Past stock updates"
          action={
            updates.length > 0 && (
              <button type="button" className="no-print btn btn-soft" onClick={() => window.print()}>
                <Printer size={20} aria-hidden="true" /> Print or save PDF
              </button>
            )
          }
        >
          Every file you brought in and every check against the shelf. Nobody can change this record.
        </SectionTitle>
      </div>
      {licence && <p className="mt-3 hidden print:block">Drug licence, Form 20: {licence}</p>}

      {updates.length === 0 ? (
        <div className="mt-8">
          <Empty title="No updates yet">Upload your stock or confirm the list, and it is recorded here.</Empty>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {updates.map((u) => {
            const late = u.kind === 'check' && gap(u) > WEEK;
            return (
              <li key={u.id} className="grid break-inside-avoid gap-x-8 gap-y-2 py-4 leading-snug [overflow-wrap:anywhere] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="text-[0.9375rem] text-muted">{formatDateTimeIST(u.created_at)}</p>
                  <p className="mt-0.5 font-semibold">
                    {u.kind === 'check'
                      ? `${u.checked_by} checked ${countLabel(u.medicine_count, 'medicine')} against the shelf`
                      : `${u.actor_name} uploaded ${u.file_name || 'a stock file'}`}
                  </p>
                  {u.kind === 'file' && <p className="text-muted">{whatChanged(u)}</p>}
                  {u.kind === 'check' && u.actor_name !== u.checked_by && <p className="text-muted">Recorded by {u.actor_name}</p>}
                  {late && (
                    <Status tone="warn" className="mt-0.5 text-[0.9375rem]">
                      {countLabel(gap(u), 'day')} after the check before it
                    </Status>
                  )}
                </div>
                {u.has_list && (
                  <button type="button" className="no-print btn btn-soft btn-sm w-fit" disabled={busy === u.id} aria-busy={busy === u.id} onClick={() => void download(u)}>
                    <DownloadSimple size={18} aria-hidden="true" /> Download the list
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {updates.length > 0 && (
        <p className="no-print mt-5 text-[0.9375rem] text-muted">
          The list from each day’s last check can be downloaded for a year.{full && ` Only the newest ${updates.length} updates are shown. Older ones are still kept.`}
        </p>
      )}
    </>
  );
}
