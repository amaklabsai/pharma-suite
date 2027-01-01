'use client';

import React, { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Check, Field, Note, NumberInput, Status, focusFirstError, useToast } from '@/components/ui';
import { validateMedicineItem } from '@/lib/compliance';
import { CATEGORY_LABEL, SCHEDULE_LABEL, STOCK_LABEL, issueText } from '@/lib/labels';
import { fillFrom, h1Salt } from '@/lib/medicine-list';
import type { MedicineCategory, MedicineItem, ScheduleClass, StockStatus } from '@/lib/types';
import { BrandInput } from './BrandInput';
import type { StockStore } from './stock-store';

// Nothing is chosen in advance: a wrong schedule or stock status is worse than an empty box.
const blank = (): MedicineItem => ({
  id: `med-${Date.now()}`,
  skuCode: '',
  brandName: '',
  genericName: '',
  manufacturer: '',
  dosageForm: '',
  strength: '',
  packSize: '',
  category: '' as MedicineCategory,
  scheduleClass: '' as ScheduleClass,
  isBannedFdc: false,
  isAlcoholGt12PctGt30ml: false,
  isPregabalin: false,
  stockStatus: '' as StockStatus,
  quantityAvailable: 0,
  mrp: 0,
  priorPrice30d: 0,
  sellingPrice: 0,
  ptr: 0,
  dpcoCeilingPrice: null,
  gstRate: null,
  hsnCode: '',
  netQuantityLmpc: '',
  unitSalePrice: '',
  countryOfOrigin: '',
  isImported: false,
  importerDetails: '',
  bestBeforeDate: '',
  returnShippingCost: null,
  description: '',
  warningNote: '',
  updatedAt: '',
});

type TextKey = { [K in keyof MedicineItem]: MedicineItem[K] extends string ? K : never }[keyof MedicineItem];
type NumberKey = 'quantityAvailable' | 'mrp' | 'priorPrice30d' | 'sellingPrice' | 'ptr';

export function MedicineForm({ store, item, onClose }: { store: StockStore; item: MedicineItem | 'new' | null; onClose: () => void }) {
  const toast = useToast();
  const isNew = item === 'new';
  const [m, setM] = useState<MedicineItem>(() => (item && item !== 'new' ? item : blank()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [problem, setProblem] = useState('');
  const [filled, setFilled] = useState(false);

  const update = (patch: Partial<MedicineItem>) => {
    setM((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setProblem('');
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in patch))));
  };
  const close = () => {
    if (busy) return;
    if (!dirty || window.confirm('Leave without saving your changes?')) onClose();
  };

  const issues = m.brandName || m.genericName ? validateMedicineItem(m) : [];
  const h1 = m.scheduleClass === 'H1' ? null : h1Salt(m.genericName, m.dosageForm);
  const blocking = issues.filter((i) => i.severity === 'error' && !(i.category === 'BANNED_FDC' && m.isBannedFdc));

  /** Keeps the form open, with everything typed, when it could not be saved. */
  const send = async (what: 'save' | 'remove', work: Promise<string | null>, done: () => void) => {
    setBusy(what);
    setProblem('');
    const message = await work;
    setBusy(null);
    if (message) return setProblem(message);
    done();
    onClose();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!m.brandName.trim()) next.brandName = 'Enter the brand name.';
    if (!m.genericName.trim()) next.genericName = 'Enter the salt or generic name.';
    if (!m.manufacturer.trim()) next.manufacturer = 'Enter the company name.';
    if (!m.skuCode.trim()) next.skuCode = 'Enter a code.';
    else if (store.medicines.some((x) => x.id !== m.id && x.skuCode.toLowerCase() === m.skuCode.trim().toLowerCase())) next.skuCode = 'Another medicine already uses this code.';
    if (!m.category) next.category = 'Choose the type.';
    if (!m.scheduleClass) next.scheduleClass = 'Choose the rule. The schedule is printed on the pack.';
    const pregabalin = m.isPregabalin || /pregabalin/i.test(`${m.brandName} ${m.genericName}`);
    if (pregabalin && m.scheduleClass !== 'H1') next.scheduleClass = 'Pregabalin is Schedule H1 by law. Choose Schedule H1.';
    if (!Number.isInteger(m.quantityAvailable) || m.quantityAvailable < 0) next.quantityAvailable = 'Enter a whole number of packs.';
    if (!m.stockStatus) next.stockStatus = 'Choose the status.';
    if (!m.packSize.trim()) next.packSize = 'Enter the pack, for example Strip of 10 Tablets.';
    if (!(m.mrp > 0)) next.mrp = 'Enter the MRP printed on the pack.';
    if (!(m.sellingPrice > 0)) next.sellingPrice = 'Enter your price.';
    else if (m.sellingPrice > m.mrp) next.sellingPrice = 'This is above the MRP.';
    else if (m.dpcoCeilingPrice !== null && m.sellingPrice > m.dpcoCeilingPrice) next.sellingPrice = 'This is above the government ceiling price.';
    if (m.sellingPrice < m.mrp && !(m.priorPrice30d > 0)) next.priorPrice30d = 'Needed when your price is below the MRP.';
    if (m.ptr > m.mrp) next.ptr = 'This is above the MRP.';
    if (!m.bestBeforeDate) next.bestBeforeDate = 'Enter the date on the pack.';
    if (!m.countryOfOrigin.trim()) next.countryOfOrigin = 'Enter the country.';
    if (m.isImported && !m.importerDetails.trim()) next.importerDetails = 'Enter the importer’s name and address.';
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstError();
    if (blocking.length > 0) return setProblem(issueText(blocking[0]));
    const tidy = { ...m, isPregabalin: pregabalin, skuCode: m.skuCode.trim(), brandName: m.brandName.trim(), genericName: m.genericName.trim() };
    void send('save', store.save(tidy), () => toast(`${tidy.brandName} ${isNew ? 'added' : 'saved'}`));
  };

  const text = (key: TextKey, label: string, extra: { hint?: string; optional?: boolean; type?: string; wide?: boolean; max?: number } = {}) => (
    <Field label={label} hint={extra.hint} optional={extra.optional} error={errors[key]} className={extra.wide ? 'sm:col-span-2' : undefined}>
      {(p) => (
        <input {...p} type={extra.type ?? 'text'} className="input" maxLength={extra.max ?? 160} value={m[key]} onChange={(e) => update({ [key]: e.target.value })} />
      )}
    </Field>
  );
  const number = (key: NumberKey, label: string, hint?: string) => (
    <Field label={label} hint={hint} error={errors[key]}>
      {(p) => <NumberInput {...p} value={m[key] || null} onChange={(v) => update({ [key]: v ?? 0 })} />}
    </Field>
  );

  return (
    <Sheet
      open={item !== null}
      onClose={close}
      title={isNew ? 'Add medicine' : m.brandName || 'Medicine'}
      footer={
        <>
          <div role="alert">
            {problem && (
              <Note tone="bad" className="mb-4">
                {problem}
              </Note>
            )}
          </div>
          <div className="flex gap-3">
            <button type="submit" form="medicine-form" className="btn btn-primary flex-1" disabled={busy !== null} aria-busy={busy === 'save'}>
              {isNew ? 'Add medicine' : 'Save changes'}
            </button>
            {!isNew && item && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy !== null}
                aria-busy={busy === 'remove'}
                onClick={() =>
                  void send('remove', store.remove(item), () =>
                    toast(`${item.brandName} deleted`, async () => {
                      const message = await store.save(item);
                      if (message) toast(message, undefined, true);
                    })
                  )
                }
              >
                Delete
              </button>
            )}
          </div>
        </>
      }
    >
      <form id="medicine-form" noValidate onSubmit={submit} data-dirty={dirty} className="space-y-9">
        {issues.length > 0 && (
          <ul role="status" className="space-y-1.5 rounded-control bg-tint px-4 py-3 leading-snug">
            {[...new Map(issues.map((i) => [issueText(i), i.severity])).entries()].map(([line, severity]) => (
              <li key={line}>
                <Status tone={severity === 'error' ? 'bad' : severity === 'warning' ? 'warn' : 'plain'} className="items-start! [&>span:first-child]:mt-1.5">
                  {line}
                </Status>
              </li>
            ))}
          </ul>
        )}

        <Group title="Medicine">
          <Field
            label="Brand name"
            hint={filled ? 'We filled in the salt, company, form and strength. Check them against the pack.' : store.suggest && 'Type 3 letters to choose from medicines sold in India.'}
            error={errors.brandName}
            className="sm:col-span-2"
          >
            {(p) => (
              <BrandInput
                control={p}
                value={m.brandName}
                suggest={store.suggest ?? (async () => [])}
                credit={store.suggestCredit}
                onChange={(brandName) => {
                  update({ brandName });
                  setFilled(false);
                }}
                onPick={(medicine) => {
                  // A pregabalin brand chosen by mistake must not leave its rule on the next one.
                  update({ ...(m.isPregabalin && { isPregabalin: false, scheduleClass: '' as ScheduleClass }), ...fillFrom(medicine) });
                  setFilled(true);
                }}
              />
            )}
          </Field>
          {text('genericName', 'Salt or generic name', { wide: true, max: 300 })}
          {text('manufacturer', 'Company', { wide: true })}
          {text('skuCode', 'Your code', { max: 40 })}
          {text('dosageForm', 'Form', { optional: true, max: 100, hint: 'For example Tablet or Syrup' })}
          {text('strength', 'Strength', { optional: true, max: 100 })}
          {text('packSize', 'Pack')}
          <Field label="Type" error={errors.category}>
            {(p) => (
              <select {...p} className="input" value={m.category} onChange={(e) => update({ category: e.target.value as MedicineCategory })}>
                <option value="" disabled>
                  Choose
                </option>
                {(Object.keys(CATEGORY_LABEL) as MedicineCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {CATEGORY_LABEL[k]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Sale rule" hint={h1 && `Schedule H1 covers ${h1}. Check the pack.`} error={errors.scheduleClass}>
            {(p) => (
              <select {...p} className="input" value={m.scheduleClass} onChange={(e) => update({ scheduleClass: e.target.value as ScheduleClass })}>
                <option value="" disabled>
                  Choose
                </option>
                {(Object.keys(SCHEDULE_LABEL) as ScheduleClass[]).map((k) => (
                  <option key={k} value={k}>
                    {SCHEDULE_LABEL[k]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="sm:col-span-2">
            <Check checked={m.isPregabalin} onChange={(v) => update({ isPregabalin: v, ...(v && { scheduleClass: 'H1' as const }) })}>
              Contains pregabalin
            </Check>
            <Check checked={m.isAlcoholGt12PctGt30ml} onChange={(v) => update({ isAlcoholGt12PctGt30ml: v })}>
              Liquid with over 12% alcohol, in a pack above 30 ml
            </Check>
            <Check checked={m.isBannedFdc} onChange={(v) => update({ isBannedFdc: v })} hint="Hides it from customers.">
              Banned combination
            </Check>
          </div>
        </Group>

        <Group title="Stock">
          <Field label="Status" error={errors.stockStatus}>
            {(p) => (
              <select {...p} className="input" value={m.stockStatus} onChange={(e) => update({ stockStatus: e.target.value as StockStatus })}>
                <option value="" disabled>
                  Choose
                </option>
                {(Object.keys(STOCK_LABEL) as StockStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {STOCK_LABEL[k].text}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {number('quantityAvailable', 'Packs in stock')}
          {text('bestBeforeDate', 'Best before', { type: 'date' })}
        </Group>

        <Group title="Price in rupees">
          {number('mrp', 'MRP')}
          {number('sellingPrice', 'Your price', 'What the customer pays. Hospital lists call it PTC.')}
          {number('priorPrice30d', 'Lowest price in 30 days')}
          <Field label="Government ceiling price" optional>
            {(p) => <NumberInput {...p} value={m.dpcoCeilingPrice} onChange={(v) => update({ dpcoCeilingPrice: v })} />}
          </Field>
          <Field label="PTR" optional hint="What you pay for it. Only a hospital pharmacy’s list shows this." error={errors.ptr}>
            {(p) => <NumberInput {...p} value={m.ptr || null} onChange={(v) => update({ ptr: v ?? 0 })} />}
          </Field>
          <Field label="GST" optional hint="Needed before you can print a cash memo">
            {(p) => (
              <select {...p} className="input" value={m.gstRate ?? ''} onChange={(e) => update({ gstRate: e.target.value === '' ? null : Number(e.target.value) })}>
                <option value="">Not set</option>
                <option value={5}>5%</option>
                <option value={0}>None (life-saving drug)</option>
              </select>
            )}
          </Field>
          {text('hsnCode', 'HSN code', { optional: true, max: 8 })}
          <Field label="Cost to send it back" optional hint="Enter 0 if it is free. Needed for home delivery.">
            {(p) => <NumberInput {...p} value={m.returnShippingCost} onChange={(v) => update({ returnShippingCost: v })} />}
          </Field>
        </Group>

        <Group title="Label details">
          {text('netQuantityLmpc', 'Net quantity', { optional: true, hint: 'For example 15 Tablets' })}
          {text('unitSalePrice', 'Unit price', { optional: true, hint: 'For example Rs 2.10 / tablet' })}
          <Field label="Country of origin" error={errors.countryOfOrigin}>
            {(p) => (
              <input
                {...p}
                className="input"
                maxLength={80}
                value={m.countryOfOrigin}
                onChange={(e) => update({ countryOfOrigin: e.target.value, isImported: !['', 'india'].includes(e.target.value.trim().toLowerCase()) })}
              />
            )}
          </Field>
          {m.isImported && text('importerDetails', 'Importer', { wide: true, max: 240 })}
          <Field label="Description" optional className="sm:col-span-2">
            {(p) => <textarea {...p} className="input min-h-20" maxLength={600} value={m.description} onChange={(e) => update({ description: e.target.value })} />}
          </Field>
          {text('warningNote', 'Warning shown to customers', { optional: true, wide: true, max: 240 })}
        </Group>
      </form>
    </Sheet>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      <legend className="heading mb-4 font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}
