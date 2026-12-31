'use client';

import React, { useState } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react';
import { save } from '@/components/QrCode';
import { Sheet } from '@/components/Sheet';
import { Check, Note, useToast } from '@/components/ui';
import { countLabel, formatINR, validateMedicineItem } from '@/lib/compliance';
import { blankNotes, generateCsvTemplate, parseMedicineCsv } from '@/lib/csv';
import { issueText } from '@/lib/labels';
import { changedColumns } from '@/lib/medicines';
import type { MedicineItem } from '@/lib/types';
import type { StockStore } from './stock-store';

interface Preview {
  fileName: string;
  /** Everything in the file that can be listed, whether or not it changes anything. */
  ready: MedicineItem[];
  added: number;
  updated: number;
  /** On the list now, but not in the file. */
  absent: MedicineItem[];
  skipped: string[];
  notes: string[];
  changed: string[];
}

export function StockImport({ store, open, onClose }: { store: StockStore; open: boolean; onClose: () => void }) {
  const { medicines } = store;
  const toast = useToast();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const close = () => {
    onClose();
    setPreview(null);
    setReplace(false);
    setProblem('');
  };

  const read = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const { items, skipped, changed } = parseMedicineCsv(text, medicines);
    const seen = new Set<string>();
    const ready: MedicineItem[] = [];
    for (const item of items) {
      const code = item.skuCode.toLowerCase();
      const blocking = validateMedicineItem(item).filter((i) => i.severity === 'error' && !(i.category === 'BANNED_FDC' && item.isBannedFdc));
      if (seen.has(code)) skipped.push(`${item.brandName}: The code ${item.skuCode} appears twice. Only the first one was read.`);
      else if (blocking.length > 0) skipped.push(`${item.brandName}: ${issueText(blocking[0])}`);
      else ready.push(item);
      seen.add(code);
    }
    const saved = new Map(medicines.map((m) => [m.id, m]));
    const inFile = new Set(ready.map((m) => m.id));
    setReplace(false);
    setProblem('');
    setPreview({
      fileName: file.name,
      ready,
      added: ready.filter((m) => !saved.has(m.id)).length,
      updated: ready.filter((m) => saved.has(m.id) && Object.keys(changedColumns(m, saved.get(m.id))).length > 0).length,
      absent: medicines.filter((m) => !inFile.has(m.id)),
      skipped,
      notes: blankNotes(ready),
      changed: changed.filter((c) => inFile.has(c.id)).map((c) => c.text),
    });
  };

  const changes = preview ? preview.added + preview.updated : 0;
  const same = preview ? preview.ready.length - changes : 0;
  const removed = replace && preview ? preview.absent : [];

  const bringIn = async () => {
    if (!preview || busy) return;
    setBusy(true);
    setProblem('');
    const message = await store.importList(preview.ready, removed);
    setBusy(false);
    if (message) return setProblem(message);
    toast(`${countLabel(changes, 'medicine')} imported${removed.length > 0 ? `, ${removed.length.toLocaleString('en-IN')} removed` : ''}. Check the shelf, then confirm the list.`);
    close();
  };

  return (
    <Sheet
      open={open}
      onClose={() => !busy && close()}
      title="Import stock"
      footer={
        changes + removed.length > 0 ? (
          <>
            <div role="alert">
              {problem && (
                <Note tone="bad" className="mb-4">
                  {problem}
                </Note>
              )}
            </div>
            <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void bringIn()}>
              {busy ? 'Saving…' : removed.length > 0 ? `Replace the list with ${countLabel(preview!.ready.length, 'medicine')}` : `Import ${countLabel(changes, 'medicine')}`}
            </button>
          </>
        ) : undefined
      }
    >
      <p className="text-muted">Medicines with the same code are updated, and a blank cell keeps what you already have. New codes are added.</p>
      <label className="mt-5 flex min-h-24 items-center gap-4 rounded-panel border-[1.5px] border-dashed border-edge px-5 py-4 transition-colors hover:border-blue has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue">
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={read} />
        <UploadSimple size={26} aria-hidden="true" className="shrink-0 text-blue" />
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{preview ? `${preview.fileName}. Choose another file` : 'Choose a CSV file'}</span>
      </label>
      <button
        type="button"
        className="btn btn-text mt-2 -ml-2.5"
        onClick={() => {
          const url = URL.createObjectURL(new Blob([generateCsvTemplate(medicines)], { type: 'text/csv;charset=utf-8' }));
          save(url, 'stock-template.csv');
          URL.revokeObjectURL(url);
        }}
      >
        <DownloadSimple size={20} aria-hidden="true" /> Download a template
      </button>

      {preview && (
        <div role="status" className="mt-5 space-y-5">
          <Note tone={preview.ready.length > 0 ? 'ok' : 'bad'}>
            {preview.ready.length > 0
              ? changes > 0
                ? `${countLabel(preview.added, 'new medicine')} and ${countLabel(preview.updated, 'update')} ready.${same > 0 ? ` ${countLabel(same, 'medicine')} already up to date.` : ''}`
                : 'Your list already matches this file.'
              : 'Nothing in this file can be imported.'}
          </Note>
          {preview.skipped.length > 0 && (
            <Note tone="warn">
              <p className="font-semibold">{countLabel(preview.skipped.length, 'row')} left out. Fix them in the file and choose it again.</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {preview.skipped.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {preview.skipped.length > 8 && <p className="mt-1">And {preview.skipped.length - 8} more.</p>}
            </Note>
          )}
          {preview.changed.length > 0 && (
            <Note tone="warn">
              <p className="font-semibold">Different from your file</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {preview.changed.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </Note>
          )}
          {preview.notes.length > 0 && (
            <Note>
              <p className="font-semibold">Left blank, not filled in for you</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {preview.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Note>
          )}
          {preview.ready.length > 0 && (
            <>
              <ul className="divide-y divide-line border-y border-line">
                {preview.ready.slice(0, 5).map((m) => (
                  <li key={m.id} className="flex justify-between gap-4 py-2.5 leading-snug">
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {m.brandName}
                      <span className="block text-[0.9375rem] text-muted">{m.skuCode}</span>
                    </span>
                    <span className="font-medium">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'No price'}</span>
                  </li>
                ))}
              </ul>
              {preview.absent.length > 0 && (
                <Check
                  checked={replace}
                  disabled={preview.skipped.length > 0}
                  onChange={setReplace}
                  hint={
                    preview.skipped.length > 0
                      ? 'Fix the rows left out first, or those medicines would be removed.'
                      : `${countLabel(preview.absent.length, 'medicine')} on your list, but not in the file, will be removed.`
                  }
                >
                  Replace the whole list
                </Check>
              )}
              {removed.length > 0 && (
                <Note tone="warn">
                  <p className="font-semibold">Will be removed</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {removed.slice(0, 8).map((m) => (
                      <li key={m.id}>{m.brandName}</li>
                    ))}
                  </ul>
                  {removed.length > 8 && <p className="mt-1">And {(removed.length - 8).toLocaleString('en-IN')} more.</p>}
                </Note>
              )}
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
