'use client';

import React, { useState } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react';
import { save } from '@/components/QrCode';
import { Sheet } from '@/components/Sheet';
import { Field, Note, useToast } from '@/components/ui';
import { countLabel, formatINR, validateMedicineItem } from '@/lib/compliance';
import { blankNotes, leftOutCsv, readStock, stockCsv, toCells, type LeftOut } from '@/lib/csv';
import { issueText } from '@/lib/labels';
import { changedColumns } from '@/lib/medicines';
import {
  COLUMN_LABEL,
  CSV_HEADERS,
  decodeFile,
  examples,
  guessColumns,
  isOurs,
  matchedBefore,
  readTable,
  type ColumnMatch,
  type CsvColumn,
  type StockTable,
} from '@/lib/stock-file';
import type { MedicineItem } from '@/lib/types';
import type { StockStore } from './stock-store';

interface Chosen {
  name: string;
  table: StockTable;
  match: ColumnMatch;
}

interface Preview {
  /** Everything in the file that can be listed, whether or not it changes anything. */
  ready: MedicineItem[];
  added: number;
  updated: number;
  /** On the list now, but not in the file. */
  absent: MedicineItem[];
  leftOut: LeftOut[];
  notes: string[];
  changed: string[];
  combined: string[];
}

/** What to do with medicines that are not in the file. */
type Absent = 'keep' | 'sold_out' | 'remove';

/** What a weekly file usually has. The rest are asked for under "More columns". */
const USUAL: CsvColumn[] = ['sku_code', 'brand_name', 'quantity_available', 'mrp', 'selling_price', 'best_before_date'];

function compare({ table, match }: Chosen, medicines: MedicineItem[]): Preview {
  const { items, leftOut, changed, combined, absent } = readStock(table, match, medicines);
  const ready: MedicineItem[] = [];
  for (const item of items) {
    const blocking = validateMedicineItem(item).filter((i) => i.severity === 'error' && !(i.category === 'BANNED_FDC' && item.isBannedFdc));
    if (blocking.length > 0) leftOut.push({ text: `${item.brandName}: ${issueText(blocking[0])}`, cells: toCells(item) });
    else ready.push(item);
  }
  const saved = new Map(medicines.map((m) => [m.id, m]));
  const listed = new Set(ready.map((m) => m.id));
  return {
    ready,
    added: ready.filter((m) => !saved.has(m.id)).length,
    updated: ready.filter((m) => saved.has(m.id) && Object.keys(changedColumns(m, saved.get(m.id))).length > 0).length,
    absent,
    leftOut,
    notes: blankNotes(ready),
    changed: changed.filter((c) => listed.has(c.id)).map((c) => c.text),
    combined,
  };
}

function download(csv: string, name: string) {
  // The mark at the start makes Excel read Hindi and the rupee sign correctly.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  save(url, name);
  URL.revokeObjectURL(url);
}

function Some({ items, most = 8 }: { items: string[]; most?: number }) {
  return (
    <>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.slice(0, most).map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      {items.length > most && <p className="mt-1">And {(items.length - most).toLocaleString('en-IN')} more.</p>}
    </>
  );
}

const stockText = (m: MedicineItem) =>
  m.stockStatus === 'out_of_stock' ? 'Out of stock' : m.quantityAvailable > 0 ? `${m.quantityAvailable.toLocaleString('en-IN')} in stock` : 'In stock';

/** Closes with true when the list is ready to be checked against the shelf. */
export function StockImport({ store, open, onClose }: { store: StockStore; open: boolean; onClose: (saved: boolean) => void }) {
  const { medicines } = store;
  const toast = useToast();
  const [file, setFile] = useState<Chosen | null>(null);
  const [matching, setMatching] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [absent, setAbsent] = useState<Absent>('keep');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const clear = () => {
    setFile(null);
    setMatching(false);
    setPreview(null);
    setAbsent('keep');
    setProblem('');
  };
  const close = (saved = false) => {
    onClose(saved);
    clear();
  };

  const check = (next: Chosen) => {
    setMatching(false);
    setAbsent('keep');
    setProblem('');
    setPreview(compare(next, medicines));
  };

  const choose = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    clear();
    const table = readTable(decodeFile(new Uint8Array(await chosen.arrayBuffer())));
    if ('error' in table) return setProblem(table.error);
    const before = isOurs(table) ? undefined : matchedBefore(table, store.earlier ?? []);
    const next = { name: chosen.name, table, match: before ?? guessColumns(table) };
    setFile(next);
    if (before || isOurs(table)) check(next);
    else setMatching(true);
  };

  const pick = (column: CsvColumn, heading: string) =>
    setFile((f) => {
      if (!f) return f;
      const { [column]: _old, ...rest } = f.match;
      return { ...f, match: heading ? { ...rest, [column]: heading } : rest };
    });

  const changes = preview ? preview.added + preview.updated : 0;
  const same = preview ? preview.ready.length - changes : 0;
  const inStock = preview ? preview.absent.filter((m) => m.stockStatus !== 'out_of_stock') : [];
  const removed = absent === 'remove' && preview ? preview.absent : [];
  const soldOut = absent === 'sold_out' ? inStock : [];
  const total = changes + removed.length + soldOut.length;

  const bringIn = async () => {
    if (!file || !preview || busy) return;
    setBusy(true);
    setProblem('');
    const items = [...preview.ready, ...soldOut.map((m): MedicineItem => ({ ...m, stockStatus: 'out_of_stock', quantityAvailable: 0 }))];
    const message = await store.importList(items, removed, { name: file.name, columns: file.match, leftOut: preview.leftOut.length });
    setBusy(false);
    if (message) return setProblem(message);
    toast(`${countLabel(total, 'change')} saved`);
    close(true);
  };

  const canRead = Boolean(file?.match.sku_code) && Object.keys(file?.match ?? {}).length > 1;
  const columnField = (c: CsvColumn) => {
    const heading = file!.match[c] ?? '';
    const seen = heading ? examples(file!.table, heading) : [];
    return (
      <Field
        key={c}
        label={COLUMN_LABEL[c]}
        hint={
          seen.length > 0
            ? `In your file: ${seen.join(', ').slice(0, 90)}`
            : c === 'sku_code'
              ? 'We use it to find the same medicine next week. If your file has no codes, choose the medicine name.'
              : undefined
        }
      >
        {(p) => (
          <select {...p} className="input" value={heading} onChange={(e) => pick(c, e.target.value)}>
            <option value="">{c === 'sku_code' ? 'Choose a column' : 'Not in this file'}</option>
            {file!.table.headings.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        )}
      </Field>
    );
  };

  const button =
    file && matching ? (
      <button type="button" className="btn btn-primary w-full" disabled={!canRead} onClick={() => check(file)}>
        Read the file
      </button>
    ) : total > 0 ? (
      <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void bringIn()}>
        {busy ? 'Saving…' : `Save ${countLabel(total, 'change')}`}
      </button>
    ) : preview && preview.ready.length > 0 ? (
      <button type="button" className="btn btn-primary w-full" onClick={() => close(true)}>
        Confirm the list
      </button>
    ) : null;

  return (
    <Sheet
      open={open}
      onClose={() => !busy && close()}
      title="Upload stock"
      footer={
        button || problem ? (
          <>
            <div role="alert">
              {problem && (
                <Note tone="bad" className={button ? 'mb-4' : ''}>
                  {problem}
                </Note>
              )}
            </div>
            {button}
          </>
        ) : undefined
      }
    >
      <p className="text-muted">Use a CSV file from your billing software. Medicines with the same code are updated, and a blank cell keeps what you already have.</p>
      <label className="mt-5 flex min-h-24 items-center gap-4 rounded-panel border-[1.5px] border-dashed border-edge px-5 py-4 transition-colors hover:border-blue has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue">
        <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => void choose(e)} />
        <UploadSimple size={26} aria-hidden="true" className="shrink-0 text-blue" />
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{file ? `${file.name}. Choose another file` : 'Choose a CSV file'}</span>
      </label>
      {!file && (
        <button
          type="button"
          className="btn btn-text mt-2 -ml-2.5"
          onClick={() => download(stockCsv(medicines), medicines.length > 0 ? 'stock-list.csv' : 'stock-template.csv')}
        >
          <DownloadSimple size={20} aria-hidden="true" /> {medicines.length > 0 ? 'Download your list to edit' : 'Download a template'}
        </button>
      )}

      {file && matching && (
        <div className="mt-6 space-y-5">
          <div>
            <h3 className="heading">Match your columns</h3>
            <p className="mt-1 text-muted">Tell us which column holds what.{store.earlier && ' We remember it for next week.'}</p>
          </div>
          {USUAL.map(columnField)}
          <details>
            <summary className="link w-fit cursor-pointer py-2">More columns</summary>
            <p className="mb-5 mt-1 text-muted">A medicine that is new to your list also needs its salt, schedule and type.</p>
            <div className="space-y-5">{CSV_HEADERS.filter((c) => !USUAL.includes(c)).map(columnField)}</div>
          </details>
        </div>
      )}

      {preview && file && !matching && (
        <div role="status" className="mt-5 space-y-5">
          <Note tone={preview.ready.length > 0 ? 'ok' : 'bad'}>
            {preview.ready.length > 0
              ? changes > 0
                ? `${[preview.added > 0 && countLabel(preview.added, 'new medicine'), preview.updated > 0 && countLabel(preview.updated, 'update')].filter(Boolean).join(' and ')} ready.${same > 0 ? ` ${countLabel(same, 'medicine')} already up to date.` : ''}`
                : 'Your list already matches this file.'
              : 'Nothing in this file can be brought in.'}
            {!isOurs(file.table) && (
              <button type="button" className="link mt-1 block py-1" onClick={() => setMatching(true)}>
                Change how the columns are read
              </button>
            )}
          </Note>
          {preview.leftOut.length > 0 && (
            <Note tone="warn">
              <p className="font-semibold">{countLabel(preview.leftOut.length, 'row')} left out</p>
              <Some items={preview.leftOut.map((l) => l.text)} />
              <p className="mt-2">
                {preview.ready.length > 0 && 'You can save the rest now. '}To add these, fill in what is missing and upload them as their own file.
              </p>
              <button type="button" className="link mt-1 py-1" onClick={() => download(leftOutCsv(preview.leftOut), 'stock-to-fix.csv')}>
                Download the rows left out
              </button>
            </Note>
          )}
          {preview.combined.length > 0 && (
            <Note>
              <p className="font-semibold">{countLabel(preview.combined.length, 'medicine')} on more than one row</p>
              <p className="mt-1">We added the quantities together. Price and expiry come from the first row in stock.</p>
              <Some items={preview.combined} most={3} />
            </Note>
          )}
          {preview.changed.length > 0 && (
            <Note tone="warn">
              <p className="font-semibold">Different from your file</p>
              <Some items={preview.changed} />
            </Note>
          )}
          {preview.notes.length > 0 && (
            <Note>
              <p className="font-semibold">Left blank, not filled in for you</p>
              <Some items={preview.notes} />
            </Note>
          )}
          {preview.ready.length > 0 && (
            <ul className="divide-y divide-line border-y border-line">
              {preview.ready.slice(0, 5).map((m) => (
                <li key={m.id} className="flex justify-between gap-4 py-2.5 leading-snug">
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {m.brandName}
                    <span className="block text-[0.9375rem] text-muted">{m.skuCode}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-medium">{stockText(m)}</span>
                    <span className="block text-[0.9375rem] text-muted">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'No price'}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {preview.ready.length > 0 && preview.absent.length > 0 && (
            <>
              <Field
                label={`${countLabel(preview.absent.length, 'medicine')} on your list ${preview.absent.length === 1 ? 'is' : 'are'} not in this file`}
                hint="Some billing reports leave out medicines with no stock."
              >
                {(p) => (
                  <select {...p} className="input" value={absent} onChange={(e) => setAbsent(e.target.value as Absent)}>
                    <option value="keep">Leave them as they are</option>
                    <option value="sold_out" disabled={inStock.length === 0}>
                      Mark them out of stock
                    </option>
                    <option value="remove">Remove them from the list</option>
                  </select>
                )}
              </Field>
              {soldOut.length + removed.length > 0 && (
                <Note tone="warn">
                  <p className="font-semibold">{removed.length > 0 ? 'Will be removed' : 'Will be marked out of stock'}</p>
                  <Some items={(removed.length > 0 ? removed : soldOut).map((m) => m.brandName)} />
                </Note>
              )}
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
