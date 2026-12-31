'use client';

import React, { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Check, Field, Note, focusFirstError, useToast } from '@/components/ui';
import { countLabel } from '@/lib/compliance';

export interface StockCheck {
  /** How many medicines are on the list. */
  count: number;
  /** Who is signed in, offered as the person who checked. */
  checker: string;
  /** Resolves to a message when it could not be saved, or null when it was. */
  confirm: (checkedBy: string) => Promise<string | null>;
}

/** Moves the public "updated" date, so it asks who checked and that they really did. */
export function ConfirmStock({ check, open, onClose }: { check: StockCheck; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(check.checker);
  const [checked, setChecked] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; checked?: string }>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const close = () => {
    onClose();
    setChecked(false);
    setErrors({});
    setProblem('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next = {
      ...(name.trim().length < 2 && { name: 'Enter the name of the person who checked.' }),
      ...(!checked && { checked: 'Tick this once the list matches the shelf.' }),
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstError();
    setBusy(true);
    setProblem('');
    const message = await check.confirm(name.trim());
    setBusy(false);
    if (message) return setProblem(message);
    toast('Stock list confirmed');
    close();
  };

  return (
    <Sheet
      open={open}
      onClose={() => !busy && close()}
      title="Confirm the stock list"
      footer={
        <>
          <div role="alert">
            {problem && (
              <Note tone="bad" className="mb-4">
                {problem}
              </Note>
            )}
          </div>
          <button type="submit" form="confirm-stock" className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>
            Confirm for today
          </button>
        </>
      }
    >
      <form id="confirm-stock" noValidate onSubmit={submit} className="space-y-5">
        <p className="text-muted">Customers will see that the list was updated today. The name is kept as a record.</p>
        <Field label="Who checked it?" error={errors.name}>
          {(p) => (
            <input
              {...p}
              className="input"
              autoComplete="name"
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors(({ name: _fixed, ...rest }) => rest);
              }}
            />
          )}
        </Field>
        <Check
          checked={checked}
          onChange={(v) => {
            setChecked(v);
            setErrors(({ checked: _fixed, ...rest }) => rest);
          }}
          error={errors.checked}
        >
          I checked {countLabel(check.count, 'medicine')} against the shelf and the list is correct
        </Check>
      </form>
    </Sheet>
  );
}
