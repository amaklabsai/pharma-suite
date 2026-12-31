'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { CaretRight, MagnifyingGlass, SlidersHorizontal } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { Check, Empty, Field, Status, cx } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { countLabel, formatDateTimeIST, formatINR, isPublicItem } from '@/lib/compliance';
import { CATEGORY_LABEL, SCHEDULE_LABEL, STOCK_LABEL, callOrVisit, freshnessText, needsPrescription } from '@/lib/labels';
import type { MedicineCategory, MedicineItem, ScheduleClass } from '@/lib/types';
import { usePaged } from '@/lib/use-paged';
import { MedicineSheet } from './MedicineSheet';

type Sort = 'name' | 'price_up' | 'price_down' | 'origin';

export function MedicineFinder({ initialQuery = '' }: { initialQuery?: string }) {
  const { hydrated, stock, dataVersion, storeProfile: s, medicines } = useApp();
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<'all' | MedicineCategory>('all');
  const [schedule, setSchedule] = useState<'all' | ScheduleClass>('all');
  const [origin, setOrigin] = useState<'all' | 'india' | 'imported'>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showTradePrices, setShowTradePrices] = useState(s.hospitalPtrPtcMode);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<MedicineItem | null>(null);
  const results = useRef<HTMLDivElement>(null);

  useEffect(() => setShowTradePrices(s.hospitalPtrPtcMode), [dataVersion, s.hospitalPtrPtcMode]);

  const query = useDeferredValue(search.trim().toLowerCase());
  const listed = useMemo(() => medicines.filter(isPublicItem), [medicines]);
  const categories = useMemo(
    () => (Object.keys(CATEGORY_LABEL) as MedicineCategory[]).filter((c) => listed.some((m) => m.category === c)),
    [listed]
  );

  const found = useMemo(() => {
    const rows = listed.filter(
      (m) =>
        (category === 'all' || m.category === category) &&
        (schedule === 'all' || m.scheduleClass === schedule) &&
        (origin === 'all' || (origin === 'imported' ? m.isImported : m.countryOfOrigin.toLowerCase() === 'india')) &&
        (!inStockOnly || m.stockStatus !== 'out_of_stock') &&
        (!query || `${m.brandName} ${m.genericName} ${m.manufacturer} ${m.skuCode} ${m.countryOfOrigin}`.toLowerCase().includes(query))
    );
    const by: Record<Sort, (a: MedicineItem, b: MedicineItem) => number> = {
      name: (a, b) => a.brandName.localeCompare(b.brandName),
      price_up: (a, b) => a.sellingPrice - b.sellingPrice,
      price_down: (a, b) => b.sellingPrice - a.sellingPrice,
      origin: (a, b) => a.countryOfOrigin.localeCompare(b.countryOfOrigin),
    };
    return rows.sort(by[sort]);
  }, [listed, category, schedule, origin, inStockOnly, query, sort]);

  const { visible, remaining, showMore } = usePaged(found, [query, category, schedule, origin, inStockOnly, sort].join('|'));
  const fresh = freshnessText(s.stockLastUpdatedAt);
  const activeFilters = Number(schedule !== 'all') + Number(origin !== 'all') + Number(inStockOnly);

  const clear = () => {
    setSearch('');
    setCategory('all');
    setSchedule('all');
    setOrigin('all');
    setInStockOnly(false);
  };

  return (
    <>
      <section className="wrap pt-10 sm:pt-16">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div>
            <h1 className="display">Find a medicine</h1>
            <p className="mt-4 text-lg text-muted [overflow-wrap:anywhere]">
              {s.storeName}
              {s.licenceTitle && `, ${s.licenceTitle.toLowerCase()}`}
              {s.revenueDistrict && ` in ${s.revenueDistrict}`}
            </p>
            <form
              role="search"
              className="relative mt-7"
              onSubmit={(e) => {
                e.preventDefault();
                results.current?.scrollIntoView();
              }}
            >
              <label htmlFor="medicine-search" className="sr-only">
                Search by medicine, salt or company
              </label>
              <MagnifyingGlass size={24} aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="medicine-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Medicine, salt or company"
                className="input min-h-16! rounded-[18px]! pl-14! text-lg!"
              />
            </form>
          </div>

          <figure className="max-w-md lg:max-w-none">
            {hydrated ? <WeekStrip daysAgo={fresh.daysAgo} className="w-full" /> : <div className="skeleton aspect-[448/172] rounded-[18px]!" />}
            <figcaption className="mt-4 min-h-12 leading-snug">
              {hydrated && (
                <>
                  <Status tone={fresh.status === 'fresh' ? 'ok' : fresh.status === 'due_soon' ? 'warn' : 'bad'}>
                    Stock list: {fresh.updated.toLowerCase()}
                  </Status>
                  <span className="block text-[0.9375rem] text-muted">
                    {s.stockLastUpdatedAt && `${formatDateTimeIST(s.stockLastUpdatedAt)}. `}
                    {fresh.next}.
                  </span>
                </>
              )}
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="medicines" aria-label="Medicines" className="wrap mt-10 sm:mt-14">
        <div ref={results} className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Type" className="scroll-x -mx-5 flex max-w-[calc(100%+40px)] gap-2 px-5 py-1">
            {(['all', ...categories] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={cx(
                  'btn btn-sm shrink-0 rounded-full! font-medium!',
                  category === c ? 'bg-ink text-white' : 'bg-tint text-ink hover:bg-[#e9ebef]'
                )}
              >
                {c === 'all' ? 'All' : CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-text btn-sm max-md:-ml-2.5"
            aria-expanded={showFilters}
            aria-controls="more-filters"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Sort and filter{activeFilters > 0 && ` (${activeFilters})`}
          </button>
        </div>

        <div id="more-filters" hidden={!showFilters} className="mt-4 rounded-panel bg-tint p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Sort by">
              {(p) => (
                <select {...p} className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="name">Name, A to Z</option>
                  <option value="price_up">Price, lowest first</option>
                  <option value="price_down">Price, highest first</option>
                  <option value="origin">Country of origin</option>
                </select>
              )}
            </Field>
            <Field label="Prescription rule">
              {(p) => (
                <select {...p} className="input" value={schedule} onChange={(e) => setSchedule(e.target.value as typeof schedule)}>
                  <option value="all">Any</option>
                  {(Object.keys(SCHEDULE_LABEL) as ScheduleClass[]).map((k) => (
                    <option key={k} value={k}>
                      {SCHEDULE_LABEL[k]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Country of origin">
              {(p) => (
                <select {...p} className="input" value={origin} onChange={(e) => setOrigin(e.target.value as typeof origin)}>
                  <option value="all">Any</option>
                  <option value="india">Made in India</option>
                  <option value="imported">Imported</option>
                </select>
              )}
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-8">
            <Check checked={inStockOnly} onChange={setInStockOnly}>
              Hide out of stock
            </Check>
            {(showTradePrices || listed.some((m) => m.ptr > 0 || m.ptc > 0)) && (
              <Check checked={showTradePrices} onChange={setShowTradePrices}>
                Show PTR and PTC prices
              </Check>
            )}
          </div>
        </div>

        {stock === 'loading' ? (
          <div aria-hidden="true" className="mt-8 space-y-8">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="flex justify-between gap-8 pl-5">
                <div className="flex-1 space-y-2.5">
                  <div className="skeleton h-5 w-1/3" />
                  <div className="skeleton h-4 w-1/2" />
                </div>
                <div className="skeleton h-5 w-20" />
              </div>
            ))}
          </div>
        ) : stock === 'failed' ? (
          <div className="mt-8">
            <Empty
              title="We couldn’t load the stock list"
              action={
                <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                  Try again
                </button>
              }
            >
              Check your connection. You can also {callOrVisit(s.phone)}.
            </Empty>
          </div>
        ) : listed.length === 0 ? (
          <div className="mt-8">
            <Empty title="The stock list is empty right now">To ask about a medicine, {callOrVisit(s.phone)}.</Empty>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.9375rem] text-muted">
              <p role="status">{countLabel(found.length, 'medicine')}</p>
              <p className="flex items-center gap-2">
                <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-rx" />
                Red line means a prescription is needed
              </p>
            </div>

            {found.length === 0 ? (
              <div className="mt-4">
                <Empty
                  title={search.trim() ? `No match for “${search.trim()}”` : 'Nothing matches these filters'}
                  action={
                    <button type="button" className="btn btn-primary" onClick={clear}>
                      Show all medicines
                    </button>
                  }
                >
                  Check the spelling or search by the salt name on the strip. You can also {callOrVisit(s.phone)}.
                </Empty>
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {visible.map((m) => (
                  <MedicineRow key={m.id} medicine={m} trade={showTradePrices} onOpen={() => setSelected(m)} />
                ))}
              </ul>
            )}

            {remaining > 0 && (
              <div className="mt-6 text-center">
                <button type="button" className="btn btn-soft" onClick={showMore}>
                  Show more ({remaining.toLocaleString('en-IN')} left)
                </button>
              </div>
            )}
            {showTradePrices && found.length > 0 && (
              <p className="mt-4 text-[0.9375rem] text-muted">PTR is the price to the pharmacy. PTC is the price to you. The list has no paid placements.</p>
            )}
          </>
        )}
      </section>

      <MedicineSheet medicine={selected} onClose={() => setSelected(null)} />
    </>
  );
}

export function MedicineRow({ medicine: m, trade, onOpen }: { medicine: MedicineItem; trade: boolean; onOpen: () => void }) {
  const stock = STOCK_LABEL[m.stockStatus];
  const rx = needsPrescription(m.scheduleClass);
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cx(
          'group relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-start md:items-center gap-x-6 gap-y-1 py-4 pl-5 text-left transition-colors hover:bg-[#fafbfc] active:bg-tint',
          trade
            ? 'md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_84px_84px_124px_132px_20px]'
            : 'md:grid-cols-[minmax(0,1fr)_140px_160px_20px]'
        )}
      >
        {rx && <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[3px] rounded-full bg-rx" />}
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="block text-[1.0625rem] font-semibold leading-snug">{m.brandName}</span>
          <span className="block leading-snug text-muted">{m.genericName}</span>
          <span className="block text-[0.9375rem] leading-snug text-muted">{m.netQuantityLmpc || m.packSize}</span>
          {rx && <span className="sr-only">Prescription needed.</span>}
        </span>
        {trade && (
          <>
            <span className="col-span-2 min-w-0 text-[0.9375rem] leading-snug text-muted [overflow-wrap:anywhere] max-md:order-3 md:col-span-1">
              {m.manufacturer}
            </span>
            <Price label="PTR" value={m.ptr} />
            <Price label="PTC" value={m.ptc} />
          </>
        )}
        <Status tone={stock.tone} className="whitespace-nowrap text-[0.9375rem] max-md:order-2">
          {stock.text}
        </Status>
        <span className="leading-snug max-md:order-1 max-md:justify-self-end max-md:text-right md:text-right">
          <span className="block text-[1.0625rem] font-semibold">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'Ask us'}</span>
          {m.sellingPrice > 0 && m.sellingPrice < m.mrp && (
            <span className="block text-[0.9375rem] text-muted">
              MRP {formatINR(m.mrp)}
              {m.priorPrice30d > 0 && (
                <>
                  <br />
                  30-day low {formatINR(m.priorPrice30d)}
                </>
              )}
            </span>
          )}
        </span>
        <CaretRight size={18} aria-hidden="true" className="text-edge transition-transform group-hover:translate-x-0.5 max-md:hidden" />
      </button>
    </li>
  );
}

function Price({ label, value }: { label: string; value: number }) {
  return (
    <span className="text-[0.9375rem] leading-snug max-md:order-4">
      <span className="text-muted md:block">{label} </span>
      {value > 0 ? formatINR(value) : '–'}
    </span>
  );
}
