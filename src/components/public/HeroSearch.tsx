'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { useRouter } from 'next/navigation';
import { CaretRight, MagnifyingGlass } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { Status } from '@/components/ui';
import { countLabel, formatINR, isPublicItem } from '@/lib/compliance';
import { STOCK_LABEL, callOrVisit } from '@/lib/labels';
import type { MedicineItem } from '@/lib/types';

const SHOWN = 4;

/** Stock search that answers in place. Enter, or the last row, opens the full list. */
export function HeroSearch({ onOpen }: { onOpen: (m: MedicineItem) => void }) {
  const router = useRouter();
  const { stock, medicines, storeProfile: s, path } = useApp();
  const [text, setText] = useState('');
  const query = useDeferredValue(text.trim().toLowerCase());

  const found = useMemo(() => {
    if (query.length < 2) return [];
    const starts = (m: MedicineItem) => Number(!m.brandName.toLowerCase().startsWith(query));
    return medicines
      .filter((m) => isPublicItem(m) && `${m.brandName} ${m.genericName} ${m.manufacturer}`.toLowerCase().includes(query))
      .sort((a, b) => starts(a) - starts(b) || a.brandName.localeCompare(b.brandName));
  }, [medicines, query]);

  const all = `/medicines${text.trim() ? `?q=${encodeURIComponent(text.trim())}` : ''}`;

  return (
    <form
      role="search"
      className="relative text-ink"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(path(all));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setText('');
      }}
    >
      <label htmlFor="hero-search" className="sr-only">
        Search by medicine, salt or company
      </label>
      <MagnifyingGlass size={24} aria-hidden="true" className="pointer-events-none absolute left-5 top-5 z-10 text-muted" />
      <input
        id="hero-search"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Medicine, salt or company"
        className="input min-h-16! rounded-[18px]! border-white! pl-14! pr-5! text-lg! focus:shadow-[0_0_0_4px_rgb(255_255_255/0.45)]! sm:pr-36!"
      />
      <button type="submit" className="btn btn-primary absolute right-2 top-2 max-sm:sr-only">
        Search
      </button>

      <p role="status" className="sr-only">
        {query.length >= 2 && stock === 'ready' && countLabel(found.length, 'medicine')}
      </p>

      {query.length >= 2 && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-[18px] bg-white p-2 shadow-[0_20px_48px_rgb(6_24_66/0.34)]">
          {stock === 'loading' ? (
            <p className="px-3 py-3">Loading the stock list…</p>
          ) : stock === 'failed' ? (
            <p className="px-3 py-3 [overflow-wrap:anywhere]">We couldn’t load the stock list. Reload the page, or {callOrVisit(s.phone)}.</p>
          ) : found.length === 0 ? (
            <p className="px-3 py-3 [overflow-wrap:anywhere]">
              No match for “{text.trim()}”. Try the salt name on the strip, or {callOrVisit(s.phone)}.
            </p>
          ) : (
            <ul>
              {found.slice(0, SHOWN).map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(m)}
                    className="flex w-full items-center justify-between gap-4 rounded-[12px] px-3 py-2.5 text-left hover:bg-tint active:bg-[#e9ebef]"
                  >
                    <span className="min-w-0">
                      <span className="line-clamp-1 font-semibold leading-snug [overflow-wrap:anywhere]">{m.brandName}</span>
                      <span className="line-clamp-1 text-[0.9375rem] leading-snug text-muted [overflow-wrap:anywhere]">{m.genericName}</span>
                    </span>
                    <span className="shrink-0 text-right leading-snug">
                      <span className="block font-semibold">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'Ask us'}</span>
                      <Status tone={STOCK_LABEL[m.stockStatus].tone} className="text-[0.9375rem]">
                        {STOCK_LABEL[m.stockStatus].text}
                      </Status>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link href={found.length ? all : '/medicines'} className="flex min-h-11 items-center gap-1 rounded-[12px] px-3 pt-0.5 font-semibold text-blue hover:bg-blue-soft">
            {found.length > SHOWN ? `See all ${found.length} matches` : 'Open the full list'}
            <CaretRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      )}
    </form>
  );
}
