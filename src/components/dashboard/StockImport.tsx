'use client';

import React, { useState } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { save } from '@/components/QrCode';
import { Sheet } from '@/components/Sheet';
import { Check, Note, useToast } from '@/components/ui';
import { countLabel, formatINR, validateMedicineItem } from '@/lib/compliance';
import { generateCsvTemplate, parseMedicineCsv } from '@/lib/csv';
import { issueText } from '@/lib/labels';
import type { MedicineItem } from '@/lib/types';

interface Preview {
  fileName: string;
  ready: MedicineItem[];
  problems: string[];
}

/**
 * The CSV has no columns for these, so an update must not wipe them. Losing the counter-only
 * flags would make a restricted medicine deliverable.
 */
function keepDetails(row: MedicineItem, current: MedicineItem | undefined): MedicineItem {
  if (!current) return row;
  const { isBannedFdc, isAlcoholGt12PctGt30ml, isPregabalin, hsnCode, unitSalePrice, importerDetails, returnShippingCost, warningNote } = current;
  return { ...row, isBannedFdc, isAlcoholGt12PctGt30ml, isPregabalin: isPregabalin || row.isPregabalin, hsnCode, unitSalePrice, importerDetails, returnShippingCost, warningNote };
}

export function StockImport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { medicines, bulkImportMedicines } = useApp();
  const toast = useToast();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [replace, setReplace] = useState(false);

  const close = () => {
    onClose();
    setPreview(null);
    setReplace(false);
  };

  const read = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const { items, errors } = parseMedicineCsv(text);
    const current = new Map(medicines.map((m) => [m.skuCode, m]));
    const seen = new Set<string>();
    const ready: MedicineItem[] = [];
    const problems = [...errors];
    for (const row of items) {
      const item = keepDetails(row, current.get(row.skuCode));
      const blocking = validateMedicineItem(item).filter((i) => i.severity === 'error' && !(i.category === 'BANNED_FDC' && item.isBannedFdc));
      if (seen.has(item.skuCode)) problems.push(`${item.brandName}: Skipped. The code ${item.skuCode} appears twice.`);
      else if (blocking.length > 0) problems.push(`${item.brandName}: Skipped. ${issueText(blocking[0])}`);
      else ready.push(item);
      seen.add(item.skuCode);
    }
    setPreview({ fileName: file.name, ready, problems });
  };

  const known = new Set(medicines.map((m) => m.skuCode));
  const updates = preview?.ready.filter((m) => known.has(m.skuCode)).length ?? 0;
  const added = (preview?.ready.length ?? 0) - updates;

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Import stock"
      footer={
        preview && preview.ready.length > 0 ? (
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              bulkImportMedicines(preview.ready, replace);
              toast(`${countLabel(preview.ready.length, 'medicine')} imported`);
              close();
            }}
          >
            {replace ? 'Replace list with' : 'Import'} {countLabel(preview.ready.length, 'medicine')}
          </button>
        ) : undefined
      }
    >
      <p className="text-muted">Medicines with the same code are updated. New codes are added.</p>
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
              ? `${countLabel(added, 'new medicine')} and ${countLabel(updates, 'update')} ready.`
              : 'Nothing in this file can be imported.'}
          </Note>
          {preview.problems.length > 0 && (
            <Note tone="warn">
              <p className="font-semibold">{countLabel(preview.problems.length, 'row needs', 'rows need')} a look</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {preview.problems.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {preview.problems.length > 8 && <p className="mt-1">And {preview.problems.length - 8} more.</p>}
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
                    <span className="font-medium">{formatINR(m.sellingPrice)}</span>
                  </li>
                ))}
              </ul>
              <Check
                checked={replace}
                onChange={setReplace}
                hint={`Medicines missing from the file are removed. You have ${countLabel(medicines.length, 'medicine')} now.`}
              >
                Replace the whole list
              </Check>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
