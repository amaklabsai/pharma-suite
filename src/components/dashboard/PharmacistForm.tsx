'use client';

import React, { useRef } from 'react';
import { PharmacistPhoto } from '@/components/PharmacistPhoto';
import { Check, Field, FieldError, Note } from '@/components/ui';
import type { PharmacistDetails } from '@/lib/details';
import { readUpload } from '@/lib/read-upload';
import { SectionTitle } from '@/components/SectionTitle';
import { SaveBar } from './SaveBar';
import { useDetailsForm, type SaveDetails } from './use-details-form';

type TextKey = 'fullName' | 'qualification' | 'councilName' | 'registrationNumber' | 'registrationValidUpto' | 'dutyHours';

interface Props {
  saved: PharmacistDetails;
  /** A new photo arrives as a data URL. */
  onSave: SaveDetails<PharmacistDetails>;
  /** Why this person can't edit. The details still show. */
  locked?: string;
}

export function PharmacistForm({ saved, onSave, locked }: Props) {
  const { values: p, errors, setErrors, update, save, bar } = useDetailsForm(saved, onSave);
  const file = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void save();
  };

  const text = (key: TextKey, label: string, type = 'text') => (
    <Field label={label} error={errors[key]}>
      {(f) => <input {...f} type={type} className="input" maxLength={160} value={p[key]} onChange={(e) => update({ [key]: e.target.value })} />}
    </Field>
  );

  return (
    <form noValidate onSubmit={submit} data-dirty={bar.dirty}>
      <SectionTitle title="Pharmacist">Shown to every customer. Copy it from the registration certificate, and leave blank anything you don’t have yet.</SectionTitle>
      {locked && <Note className="mt-6">{locked}</Note>}

      <fieldset disabled={Boolean(locked)}>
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
      </fieldset>

      <SaveBar {...bar} />
    </form>
  );
}
