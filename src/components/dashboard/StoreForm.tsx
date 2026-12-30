'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Check, Field, focusFirstError, useToast } from '@/components/ui';
import { isCompany } from '@/lib/disclosures';
import { isEmail, isPhone } from '@/lib/labels';
import type { EntityType, LicenceTitle, StoreProfile } from '@/lib/types';
import { SectionTitle } from './Dashboard';
import { SaveBar } from './SaveBar';

type TextKey = {
  [K in keyof StoreProfile]: StoreProfile[K] extends string ? K : never;
}[keyof StoreProfile];

const TITLES: Record<LicenceTitle, string> = {
  Pharmacy: 'Pharmacy: has a pharmacist and prepares medicines',
  'Chemists and Druggists': 'Chemists and Druggists: has a pharmacist, no preparation',
  Drugstore: 'Drugstore: restricted licence, no pharmacist',
};

const ENTITIES: Record<EntityType, string> = {
  proprietorship: 'Proprietorship',
  partnership: 'Partnership',
  llp: 'LLP',
  pvt_ltd: 'Private limited company',
  ltd: 'Public limited company',
};

const isWholesale = (licence: string) => /\b(20|21)\s*-?\s*B\b|\b20\s*-?\s*G\b/i.test(licence);

export function StoreForm() {
  const { storeProfile, updateStoreProfile } = useApp();
  const toast = useToast();
  const [s, setS] = useState(storeProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = (Object.keys(s) as (keyof StoreProfile)[]).some((k) => k !== 'stockLastUpdatedAt' && k !== 'stockConfirmedBy' && s[k] !== storeProfile[k]);
  const company = isCompany(s);

  const update = (patch: Partial<StoreProfile>) => {
    setS((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in patch))));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    // Only the name is needed to save a draft. Anything filled in must still look right.
    if (!s.storeName.trim()) next.storeName = 'Enter the name on your signboard.';
    const check = (key: TextKey, ok: (v: string) => boolean, message: string) => {
      const value = s[key].trim();
      if (value && !ok(value)) next[key] = message;
    };
    for (const key of ['form20Number', 'form21Number'] as const)
      check(key, (v) => !isWholesale(v), 'This looks like a wholesale licence. Selling to patients needs a retail licence.');
    check('pincode', (v) => /^\d{6}$/.test(v), 'Enter 6 digits.');
    for (const key of ['phone', 'grievanceOfficerPhone'] as const) check(key, isPhone, 'Enter a phone number.');
    for (const key of ['email', 'registeredRxEmail', 'grievanceOfficerEmail'] as const) check(key, isEmail, 'Enter an email address.');
    check('gstin', (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i.test(v), 'A GSTIN has 15 characters, like 09ABCDE1234F1Z5.');
    check('fssaiNumber', (v) => /^\d{14}$/.test(v), 'An FSSAI number has 14 digits.');
    if (company) check('cinNumber', (v) => /^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i.test(v), 'A CIN has 21 characters.');
    check('siteUrl', (v) => /^https?:\/\/\S+\.\S+/.test(v), 'Start with https://');
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstError();
    // The stock date can change while this form is open, so it is never written back from here.
    const { stockLastUpdatedAt: _date, stockConfirmedBy: _by, darkPatternAuditState: _audit, darkPatternAuditCompletedAt: _signed, ...patch } = s;
    updateStoreProfile(patch, 'Updated store and licence details.');
    toast('Saved');
  };

  const text = (key: TextKey, label: string, extra: { hint?: string; optional?: boolean; type?: string; wide?: boolean; max?: number } = {}) => (
    <Field label={label} hint={extra.hint} optional={extra.optional} error={errors[key]} className={extra.wide ? 'sm:col-span-2' : undefined}>
      {(p) => (
        <input {...p} type={extra.type ?? 'text'} className="input" maxLength={extra.max ?? 200} value={s[key]} onChange={(e) => update({ [key]: e.target.value })} />
      )}
    </Field>
  );

  return (
    <form noValidate onSubmit={submit} data-dirty={dirty}>
      <SectionTitle title="Store and licence">These details are public. They must match your signboard and licence. Leave blank anything you don’t have yet, and your page will say “Not provided”.</SectionTitle>

      <FormGroup title="Store">
        {text('storeName', 'Store name', { wide: true })}
        <Field label="Title on the licence">
          {(p) => (
            <select {...p} className="input" value={s.licenceTitle} onChange={(e) => update({ licenceTitle: e.target.value as LicenceTitle | '' })}>
              <option value="">Choose</option>
              {(Object.keys(TITLES) as LicenceTitle[]).map((k) => (
                <option key={k} value={k}>
                  {TITLES[k]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Type of business">
          {(p) => (
            <select {...p} className="input" value={s.entityType} onChange={(e) => update({ entityType: e.target.value as EntityType | '' })}>
              <option value="">Choose</option>
              {(Object.keys(ENTITIES) as EntityType[]).map((k) => (
                <option key={k} value={k}>
                  {ENTITIES[k]}
                </option>
              ))}
            </select>
          )}
        </Field>
        {company && text('cinNumber', 'CIN', { max: 21 })}
        {company && text('fax', 'Fax', { optional: true, max: 30 })}
      </FormGroup>

      <FormGroup title="Licence">
        {text('form20Number', 'Form 20 number', { max: 60 })}
        {text('form21Number', 'Form 21 number', { max: 60 })}
        {text('licenceHolderName', 'Licence holder')}
        {text('licensingAuthority', 'Issued by')}
        {text('gstin', 'GSTIN', { optional: true, max: 15 })}
        {text('fssaiNumber', 'FSSAI number', { optional: true, max: 14, hint: 'Needed if you sell supplements' })}
      </FormGroup>

      <FormGroup title="Address and hours">
        {text('premisesAddress', 'Licensed address', { wide: true, max: 300 })}
        {text('revenueDistrict', 'District', { hint: 'Home delivery is limited to this district', max: 80 })}
        {text('stateName', 'State', { max: 80 })}
        {text('pincode', 'Pincode', { max: 6 })}
        {text('operatingHours', 'Opening hours')}
      </FormGroup>

      <FormGroup title="Contact">
        {text('phone', 'Phone', { type: 'tel', max: 20 })}
        {text('email', 'Email', { type: 'email' })}
        {text('registeredRxEmail', 'Prescription email', { type: 'email', hint: 'The one registered with the licensing authority' })}
        {text('siteUrl', 'Website address', { type: 'url', max: 300, hint: 'Used in the counter QR code' })}
      </FormGroup>

      <FormGroup title="Complaints and returns">
        {text('grievanceOfficerName', 'Person in charge of complaints')}
        {text('grievanceOfficerDesignation', 'Their role')}
        {text('grievanceOfficerPhone', 'Their phone', { type: 'tel', max: 20 })}
        {text('grievanceOfficerEmail', 'Their email', { type: 'email' })}
        {text('nchPartnerId', 'Consumer helpline partner number', { optional: true, max: 60 })}
        <Field label="Return policy" className="sm:col-span-2">
          {(p) => <textarea {...p} className="input min-h-28" maxLength={1000} value={s.returnPolicy} onChange={(e) => update({ returnPolicy: e.target.value })} />}
        </Field>
      </FormGroup>

      <FormGroup title="Hospital pharmacy">
        <Check
          className="sm:col-span-2"
          checked={s.hospitalPtrPtcMode}
          onChange={(v) => update({ hospitalPtrPtcMode: v })}
          hint="The UP directive asks hospital and in-patient pharmacies for this. Confirm with your drug inspector if you run a retail store."
        >
          Show company, PTR and PTC in the public list
        </Check>
      </FormGroup>

      <SaveBar
        dirty={dirty}
        onDiscard={() => {
          setS(storeProfile);
          setErrors({});
        }}
      />
    </form>
  );
}

export function FormGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-10 grid gap-x-5 gap-y-5 border-t border-line pt-7 sm:grid-cols-2">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="heading sm:col-span-2">
        {title}
      </h2>
      {children}
    </fieldset>
  );
}
