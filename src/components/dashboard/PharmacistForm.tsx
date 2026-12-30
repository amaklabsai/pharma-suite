'use client';

import React, { useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { PharmacistPhoto } from '@/components/PharmacistPhoto';
import { Check, Field, FieldError, focusFirstError, useToast } from '@/components/ui';
import { readUpload } from '@/lib/read-upload';
import type { PharmacistProfile } from '@/lib/types';
import { SectionTitle } from './Dashboard';
import { SaveBar } from './SaveBar';

type TextKey = 'fullName' | 'qualification' | 'councilName' | 'registrationNumber' | 'registrationValidUpto' | 'dutyHours';

export function PharmacistForm() {
  const { pharmacistProfile, updatePharmacistProfile } = useApp();
  const toast = useToast();
  const [p, setP] = useState(pharmacistProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const file = useRef<HTMLInputElement>(null);
  const dirty = (Object.keys(p) as (keyof PharmacistProfile)[]).some((k) => p[k] !== pharmacistProfile[k]);

  const update = (patch: Partial<PharmacistProfile>) => {
    setP((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in patch))));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!p.fullName.trim()) next.fullName = 'Enter the name on the registration.';
    if (!p.registrationNumber.trim()) next.registrationNumber = 'Enter the registration number.';
    if (!p.councilName.trim()) next.councilName = 'Enter the State Pharmacy Council.';
    if (!p.registrationValidUpto) next.registrationValidUpto = 'Enter the date.';
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstError();
    updatePharmacistProfile(p);
    toast('Saved. Customers see the new details now.');
  };

  const text = (key: TextKey, label: string, type = 'text') => (
    <Field label={label} error={errors[key]}>
      {(f) => <input {...f} type={type} className="input" maxLength={160} value={p[key]} onChange={(e) => update({ [key]: e.target.value })} />}
    </Field>
  );

  return (
    <form noValidate onSubmit={submit} data-dirty={dirty}>
      <SectionTitle title="Pharmacist">Shown to every customer, as the state directive requires.</SectionTitle>

      <div className="mt-8 flex flex-wrap items-end gap-6">
        <PharmacistPhoto name={p.fullName} photoUrl={p.photoUrl} className="w-36" />
        <div className="max-w-sm flex-1 basis-60">
          <p className="font-medium">Identification photo</p>
          <p className="mt-1 leading-snug text-muted">Plain background, face forward. The ethics rules do not allow promotional photos.</p>
          <input
            ref={file}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label="Pharmacist photo"
            onChange={async (e) => {
              const picked = e.target.files?.[0];
              e.target.value = '';
              if (!picked) return;
              try {
                update({ photoUrl: await readUpload(picked, { maxSide: 640, pdf: false }) });
              } catch (error) {
                setErrors((prev) => ({ ...prev, photoUrl: (error as Error).message }));
              }
            }}
          />
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => file.current?.click()}>
              {p.photoUrl ? 'Change photo' : 'Add photo'}
            </button>
            {p.photoUrl && (
              <button type="button" className="btn btn-text btn-sm" onClick={() => update({ photoUrl: null })}>
                Remove
              </button>
            )}
          </div>
          <div role="alert">{errors.photoUrl && <FieldError>{errors.photoUrl}</FieldError>}</div>
        </div>
      </div>

      <div className="mt-9 grid gap-5 sm:grid-cols-2">
        {text('fullName', 'Full name')}
        {text('qualification', 'Qualification')}
        {text('registrationNumber', 'Registration number')}
        {text('councilName', 'State Pharmacy Council')}
        {text('registrationValidUpto', 'Valid until', 'date')}
        {text('dutyHours', 'On duty')}
        <Check className="sm:col-span-2" checked={p.isInCharge} onChange={(v) => update({ isInCharge: v })}>
          This is the pharmacist in charge
        </Check>
      </div>

      <SaveBar
        dirty={dirty}
        onDiscard={() => {
          setP(pharmacistProfile);
          setErrors({});
        }}
      />
    </form>
  );
}
