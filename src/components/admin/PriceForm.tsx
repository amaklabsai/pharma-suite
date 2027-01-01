'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { refreshHomePage } from '@/app/admin/prices/actions';
import { Field, Note, NumberInput, focusFirstError, useToast } from '@/components/ui';
import { PRICE_COLUMNS, PRICE_LABEL, priceChanges, priceProblems, toPriceRow, type Prices } from '@/lib/plans';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

const KEYS = Object.keys(PRICE_COLUMNS) as (keyof Prices)[];

const HINT: Partial<Record<keyof Prices, string>> = {
  extraStoreDiscount: 'Percent off Growth or Pro for each store after the first. Enter 0 for none.',
  setupFee: 'Paid once, when you enter a pharmacy’s details for it. Enter 0 if it is free.',
};

export function PriceForm({ saved }: { saved: Prices }) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Record<keyof Prices, number | null>>(saved);
  const [errors, setErrors] = useState<Partial<Record<keyof Prices, string>>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const wrong = priceProblems(draft);
  const ready = Object.keys(wrong).length === 0;
  // Compared only once every box holds a price that can be saved.
  const changes = ready ? priceChanges(saved, draft as Prices) : [];

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors(wrong);
    if (!ready) return focusFirstError();
    setBusy(true);
    setProblem('');
    const { error } = await browserClient()
      .from('price_lists')
      .insert(toPriceRow(draft as Prices));
    if (error) {
      setBusy(false);
      return setProblem(databaseMessage(error));
    }
    try {
      await refreshHomePage();
      toast('The home page shows the new prices');
    } catch {
      toast('Saved. The home page shows the new prices within 5 minutes.');
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <form noValidate onSubmit={(e) => void save(e)} className="mt-8 space-y-8">
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {KEYS.map((key) => (
          <Field key={key} label={PRICE_LABEL[key]} hint={HINT[key]} error={errors[key]}>
            {(p) => (
              <NumberInput
                {...p}
                value={draft[key]}
                onChange={(v) => {
                  setDraft((d) => ({ ...d, [key]: v }));
                  setErrors({});
                }}
              />
            )}
          </Field>
        ))}
      </div>
      <div role="status">
        {changes.length > 0 && (
          <div className="rounded-control bg-tint px-5 py-4">
            <p className="font-semibold">What changes</p>
            <dl className="mt-2 space-y-1.5">
              {changes.map((c) => (
                <div key={c.key} className="flex flex-wrap justify-between gap-x-5">
                  <dt>{c.label}</dt>
                  <dd className="tabular-nums">
                    <span className="text-muted">{c.from}</span> to <span className="font-semibold">{c.to}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      {problem && (
        <Note tone="bad" role="alert">
          {problem}
        </Note>
      )}
      <button type="submit" className="btn btn-primary" disabled={busy || KEYS.every((k) => draft[k] === saved[k])} aria-busy={busy}>
        Show these prices on the home page
      </button>
    </form>
  );
}
