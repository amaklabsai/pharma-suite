'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import { MagnifyingGlass, PencilSimple, Plus, UploadSimple } from '@phosphor-icons/react';
import { Empty, Note, Status, useToast } from '@/components/ui';
import { countLabel, formatDateIN, formatINR, isExpired, lacksHospitalPrice, validateMedicineItem } from '@/lib/compliance';
import { STOCK_LABEL, freshnessText, isCounterOnly, issueText, needsPrescription } from '@/lib/labels';
import type { MedicineItem, StockStatus } from '@/lib/types';
import { usePaged } from '@/lib/use-paged';
import { ConfirmStock } from './ConfirmStock';
import { SectionTitle } from '@/components/SectionTitle';
import { MedicineForm } from './MedicineForm';
import { StockImport } from './StockImport';
import type { StockStore } from './stock-store';
import { WordingCheck } from './WordingCheck';

type Show = 'all' | 'attention' | 'low' | 'expiring' | 'counter' | 'unpriced';

const expiresSoon = (m: MedicineItem) =>
  Boolean(m.bestBeforeDate) && !isExpired(m) && new Date(m.bestBeforeDate).getTime() - Date.now() < 90 * 86400000;

const errorsIn = (m: MedicineItem) => validateMedicineItem(m).filter((i) => i.severity === 'error');

const SHOW: Record<Show, { label: string; match: (m: MedicineItem) => boolean }> = {
  all: { label: 'All medicines', match: () => true },
  attention: { label: 'Needs fixing', match: (m) => isExpired(m) || errorsIn(m).length > 0 },
  low: { label: 'Low or out of stock', match: (m) => m.stockStatus !== 'in_stock' },
  expiring: { label: 'Expires in 90 days', match: expiresSoon },
  counter: { label: 'Counter only', match: isCounterOnly },
  unpriced: { label: 'Hospital price missing', match: lacksHospitalPrice },
};

export function Stock({ store }: { store: StockStore }) {
  const { medicines, confirmedAt, locked } = store;
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [editing, setEditing] = useState<MedicineItem | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // Shown while it is being saved. The box stays enabled, or it would lose keyboard focus.
  const [saving, setSaving] = useState<Record<string, StockStatus>>({});
  const query = useDeferredValue(search.trim().toLowerCase());
  const fresh = freshnessText(confirmedAt);

  const rows = useMemo(
    () =>
      medicines
        .filter((m) => SHOW[show].match(m) && (!query || `${m.brandName} ${m.genericName} ${m.skuCode} ${m.manufacturer}`.toLowerCase().includes(query)))
        .sort((a, b) => a.brandName.localeCompare(b.brandName)),
    [medicines, show, query]
  );
  const { visible, remaining, showMore } = usePaged(rows, `${show}|${query}`);

  const setStatus = async (m: MedicineItem, stockStatus: StockStatus) => {
    if (m.id in saving) return;
    setSaving((prev) => ({ ...prev, [m.id]: stockStatus }));
    const problem = await store.save({ ...m, stockStatus, quantityAvailable: stockStatus === 'out_of_stock' ? 0 : m.quantityAvailable });
    setSaving(({ [m.id]: _done, ...rest }) => rest);
    if (problem) toast(problem, undefined, true);
    else toast(`${m.brandName}: ${STOCK_LABEL[stockStatus].text.toLowerCase()}`, () => void putBack(m));
  };
  const putBack = async (m: MedicineItem) => {
    const problem = await store.save(m);
    if (problem) toast(problem, undefined, true);
  };

  return (
    <>
      <SectionTitle
        title="Stock"
        action={
          !locked && (
            <>
              <button type="button" className="btn btn-soft" onClick={() => setImporting(true)}>
                <UploadSimple size={20} aria-hidden="true" /> Upload stock
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
                <Plus size={20} aria-hidden="true" /> Add medicine
              </button>
            </>
          )
        }
      >
        {fresh.updated}. {fresh.next}.{' '}
        {medicines.length > 0 && !locked && (
          <button type="button" className="link" onClick={() => setConfirming(true)}>
            Confirm the list
          </button>
        )}
        {store.historyHref && medicines.length > 0 && (
          <>
            {!locked && ' or '}
            <Link href={store.historyHref} className="link">
              {locked ? 'See' : 'see'} past updates
            </Link>
          </>
        )}
      </SectionTitle>
      {locked && <Note className="mt-6">{locked}</Note>}
      {store.notice}

      <div className="mt-7 flex flex-wrap gap-3">
        <div className="relative flex-1 basis-64">
          <label htmlFor="stock-search" className="sr-only">
            Search stock
          </label>
          <MagnifyingGlass size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id="stock-search"
            type="search"
            autoComplete="off"
            className="input pl-11!"
            placeholder="Name, salt, company or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select aria-label="Show" className="input sm:w-56!" value={show} onChange={(e) => setShow(e.target.value as Show)}>
          {(Object.keys(SHOW) as Show[]).filter((k) => k !== 'unpriced' || store.hospital).map((k) => (
            <option key={k} value={k}>
              {SHOW[k].label}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty
            title={medicines.length === 0 ? 'No stock yet' : show === 'attention' && !query ? 'Nothing needs fixing' : 'No medicines match'}
            action={
              medicines.length === 0 && !locked ? (
                <button type="button" className="btn btn-primary" onClick={() => setImporting(true)}>
                  Upload a stock file
                </button>
              ) : undefined
            }
          >
            {medicines.length === 0 && !locked ? 'Upload the list from your billing software, or add medicines one at a time.' : undefined}
          </Empty>
        </div>
      ) : (
        <>
          <p role="status" className="mt-6 text-[0.9375rem] text-muted">
            {countLabel(rows.length, 'medicine')}
          </p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {visible.map((m) => {
              const expired = isExpired(m);
              const errors = errorsIn(m);
              return (
                <li
                  key={m.id}
                  className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2.5 py-3.5 pl-5 md:grid-cols-[minmax(0,1fr)_110px_130px_172px_44px]"
                >
                  {needsPrescription(m.scheduleClass) && <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[3px] rounded-full bg-rx" />}
                  <div className="min-w-0 leading-snug [overflow-wrap:anywhere]">
                    <p className="font-semibold">{m.brandName}</p>
                    <p className="text-[0.9375rem] text-muted">{m.genericName}</p>
                    <p className="text-[0.9375rem] text-muted">{m.skuCode}</p>
                    {(expired || errors.length > 0) && (
                      <Status tone="bad" className="mt-0.5 items-start! text-[0.9375rem] [&>span:first-child]:mt-1.5">
                        {expired ? 'Past its best-before date. Hidden from customers.' : issueText(errors[0])}
                      </Status>
                    )}
                    {store.hospital && lacksHospitalPrice(m) && (
                      <Status tone="warn" className="mt-0.5 items-start! text-[0.9375rem] [&>span:first-child]:mt-1.5">
                        {!(m.ptr > 0) ? 'No PTR' : !(m.sellingPrice > 0) ? 'No selling price' : 'No company'} for the hospital price list
                      </Status>
                    )}
                  </div>
                  <p className="text-right leading-snug md:text-left">
                    <span className="block font-medium">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'No price'}</span>
                    {m.sellingPrice < m.mrp && <span className="block text-[0.9375rem] text-muted">MRP {formatINR(m.mrp)}</span>}
                  </p>
                  <p className="text-[0.9375rem] leading-snug max-md:order-4 max-md:hidden">
                    <span className="block text-muted">Best before</span>
                    <span className={expired ? 'font-medium text-bad' : expiresSoon(m) ? 'font-medium text-warn' : ''}>{formatDateIN(m.bestBeforeDate)}</span>
                  </p>
                  <select
                    aria-label={`Stock status of ${m.brandName}`}
                    className="input min-h-11!"
                    disabled={Boolean(locked)}
                    aria-busy={m.id in saving}
                    value={saving[m.id] ?? m.stockStatus}
                    onChange={(e) => void setStatus(m, e.target.value as StockStatus)}
                  >
                    {(Object.keys(STOCK_LABEL) as StockStatus[]).map((k) => (
                      <option key={k} value={k}>
                        {STOCK_LABEL[k].text}
                      </option>
                    ))}
                  </select>
                  {!locked && (
                    <button type="button" className="btn size-11 p-0! hover:bg-tint" aria-label={`Edit ${m.brandName}`} onClick={() => setEditing(m)}>
                      <PencilSimple size={20} aria-hidden="true" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {remaining > 0 && (
            <button type="button" className="btn btn-soft mt-6" onClick={showMore}>
              Show more ({remaining.toLocaleString('en-IN')} left)
            </button>
          )}
        </>
      )}

      <WordingCheck />

      <MedicineForm store={store} key={editing === 'new' ? 'new' : editing?.id} item={editing} onClose={() => setEditing(null)} />
      <ConfirmStock check={{ count: medicines.length, checker: store.checker, confirm: store.confirm }} open={confirming} onClose={() => setConfirming(false)} />
      <StockImport
        store={store}
        open={importing}
        onClose={(saved) => {
          setImporting(false);
          if (saved) setConfirming(true);
        }}
      />
    </>
  );
}
