'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { cx } from '@/components/ui';
import { brandWithStrength, type ListedMedicine } from '@/lib/medicine-list';

interface Props {
  /** From the Field around it. */
  control: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string };
  value: string;
  onChange: (value: string) => void;
  onPick: (medicine: ListedMedicine) => void;
  suggest: (text: string) => Promise<ListedMedicine[]>;
  /** Where the suggestions come from, shown below them. */
  credit: string;
}

/** The brand name, with medicines that start the same way below it. Anything can still be typed by hand. */
export function BrandInput({ control, value, onChange, onPick, suggest, credit }: Props) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  // What was typed last. Empty after choosing or closing, so nothing opens until the next key.
  const [asked, setAsked] = useState('');
  const [found, setFound] = useState<ListedMedicine[]>([]);
  const [active, setActive] = useState(-1);
  // The search is made anew on every render of the form, and that must not start it again.
  const search = useRef(suggest);
  useEffect(() => {
    search.current = suggest;
  });

  useEffect(() => {
    if (!asked) return;
    let stale = false;
    const timer = setTimeout(async () => {
      // Without an answer the form works as it always did, so a failed search says nothing.
      const next = await search.current(asked).catch(() => []);
      if (stale) return;
      setFound(next);
      setActive(-1);
    }, 180);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [asked]);

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const close = () => {
    setAsked('');
    setFound([]);
    setActive(-1);
  };
  const pick = (medicine: ListedMedicine) => {
    close();
    onPick(medicine);
  };
  // The last answer stays up while the next one is on its way, so the list doesn't blink on every key.
  const open = found.length > 0;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      // Going past either end comes back to the box itself, at -1.
      const places = found.length + 1;
      setActive((i) => ((i + 1 + (e.key === 'ArrowDown' ? 1 : -1) + places) % places) - 1);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(found[active]);
    } else if (e.key === 'Escape') {
      // Closes only the list, not the whole form.
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  return (
    <div className="relative">
      <input
        {...control}
        type="text"
        role="combobox"
        className="input"
        maxLength={160}
        autoComplete="off"
        spellCheck={false}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onBlur={close}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          onChange(e.target.value);
          const text = e.target.value.trim();
          if (text.length < 3) close();
          else setAsked(text);
        }}
      />
      <p role="status" className="sr-only">
        {open && `${found.length} suggestion${found.length === 1 ? '' : 's'}. Use the up and down arrows.`}
      </p>
      {open && (
        // Pressing the mouse here keeps the box focused, so choosing or scrolling is not taken for leaving.
        <div onMouseDown={(e) => e.preventDefault()} className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-control border border-line bg-white shadow-lg">
          <ul ref={list} id={listId} role="listbox" aria-label="Medicines" className="max-h-80 overflow-y-auto overscroll-contain py-1">
            {found.map((m, i) => (
              <li
                key={i}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => pick(m)}
                className={cx('cursor-pointer px-4 py-2.5 leading-snug', i === active && 'bg-blue-soft')}
              >
                <span className="block font-medium">
                  {brandWithStrength(m)} <span className="font-normal text-muted">{m.dosageForm}</span>
                </span>
                <span className="mt-0.5 block text-[0.9375rem]">{m.genericName}</span>
                <span className="block text-[0.9375rem] text-muted">{m.manufacturer}</span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line bg-tint px-4 py-2 text-sm text-muted">{credit}</p>
        </div>
      )}
    </div>
  );
}
