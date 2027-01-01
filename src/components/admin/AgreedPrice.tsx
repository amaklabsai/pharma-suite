'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, NumberInput, Segmented, focusFirstError, useToast } from '@/components/ui';
import { inRupees } from '@/lib/plans';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

export interface Agreed {
  amount: number;
  period: 'month' | 'year';
  note: string;
}

/** What one pharmacy was promised, for admins only. It changes nothing on the home page or the plan. */
export function AgreedPrice({ pharmacyId, saved, now }: { pharmacyId: string; saved: Agreed | null; now: string }) {
  const router = useRouter();
  const toast = useToast();
  const [amount, setAmount] = useState<number | null>(saved?.amount ?? null);
  const [period, setPeriod] = useState<Agreed['period']>(saved?.period ?? 'year');
  const [note, setNote] = useState(saved?.note ?? '');
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const same = saved ? amount === saved.amount && period === saved.period && note.trim() === saved.note : amount === null && !note.trim();

  const send = async (what: 'save' | 'remove') => {
    setBusy(what);
    setProblem('');
    const table = browserClient().from('agreed_prices');
    const { data, error: refused } = await (what === 'save'
      ? table.upsert({ pharmacy_id: pharmacyId, amount, period, note: note.trim() })
      : table.delete().eq('pharmacy_id', pharmacyId)
    ).select('pharmacy_id');
    setBusy(null);
    // The database skips rows a person may not touch instead of complaining.
    if (refused || data.length === 0) return setProblem(refused ? databaseMessage(refused) : 'Nothing was changed. Reload the page to see what is saved.');
    toast(what === 'save' ? 'Agreed price saved' : 'Agreed price removed');
    router.refresh();
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount === null || !Number.isInteger(amount) || amount < 0 || amount > 10_000_000) {
      setError('Enter whole rupees, or 0 if it is free.');
      return focusFirstError();
    }
    void send('save');
  };

  return (
    <section className="mt-14">
      <h2 className="heading">Agreed price</h2>
      <p className="mt-1 max-w-2xl text-muted">
        What you promised this pharmacy, so a new price doesn’t catch you out. Only admins see it. {now}
      </p>
      <form noValidate onSubmit={save} className="mt-5 max-w-md space-y-6">
        <div>
          <Field label="Rupees" error={error}>
            {(p) => (
              <NumberInput
                {...p}
                value={amount}
                onChange={(v) => {
                  setAmount(v);
                  setError('');
                }}
              />
            )}
          </Field>
          <div className="mt-3">
            <Segmented
              label="Paid"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'year', label: 'A year' },
                { value: 'month', label: 'A month' },
              ]}
            />
          </div>
        </div>
        <Field label="Note" optional hint="For example how long the price holds">
          {(p) => <input {...p} className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        {problem && (
          <Note tone="bad" role="alert">
            {problem}
          </Note>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-soft" disabled={busy !== null || same} aria-busy={busy === 'save'}>
            Save the agreed price
          </button>
          {saved && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy !== null}
              aria-busy={busy === 'remove'}
              onClick={() => window.confirm(`Remove the agreed price of ${inRupees(saved.amount)} a ${saved.period}?`) && void send('remove')}
            >
              Remove
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
