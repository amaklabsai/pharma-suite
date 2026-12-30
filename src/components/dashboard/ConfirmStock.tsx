'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Sheet } from '@/components/Sheet';
import { Check, Field, focusFirstError, useToast } from '@/components/ui';
import { countLabel } from '@/lib/compliance';

/** Moves the public "updated" date, so it asks who checked and that they really did. */
export function ConfirmStock({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { adminActor, medicines, confirmStock } = useApp();
  const toast = useToast();
  const [name, setName] = useState(adminActor);
  const [checked, setChecked] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; checked?: string }>({});

  const close = () => {
    onClose();
    setChecked(false);
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      ...(name.trim().length < 2 && { name: 'Enter the name of the person who checked.' }),
      ...(!checked && { checked: 'Tick this once the list matches the shelf.' }),
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstError();
    confirmStock(name.trim());
    toast('Stock list confirmed');
    close();
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Confirm the stock list"
      footer={
        <button type="submit" form="confirm-stock" className="btn btn-primary w-full">
          Confirm for today
        </button>
      }
    >
      <form id="confirm-stock" noValidate onSubmit={submit} className="space-y-5">
        <p className="text-muted">Customers will see that the list was updated today. The name is kept in Activity.</p>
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
          I checked {countLabel(medicines.length, 'medicine')} against the shelf and the list is correct
        </Check>
      </form>
    </Sheet>
  );
}
