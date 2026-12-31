'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field, Note, focusFirstError, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { RESERVED_SLUGS, toSlug } from '@/lib/slug';
import { browserClient } from '@/lib/supabase/browser';
import { PlanFields, toPlanRow, type Plan } from './PlanFields';

interface Errors {
  name?: string;
  address?: string;
  email?: string;
  paidUntil?: string;
}

export function CreatePharmacy({ today }: { today: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [address, setAddress] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [plan, setPlan] = useState<Plan>({ tier: 'starter', paidUntil: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const slug = toSlug(address ?? name);
  const owner = email.trim().toLowerCase();

  const refuse = (next: Errors) => {
    setErrors(next);
    focusFirstError();
  };
  const fixed = (key: keyof Errors) => setErrors(({ [key]: _fixed, ...rest }) => rest);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = 'Enter the name on the signboard.';
    if (slug.length < 3) next.address = 'Enter at least 3 English letters or numbers.';
    else if (RESERVED_SLUGS.has(slug)) next.address = 'Choose another address. This one is reserved.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(owner)) next.email = 'Enter the owner’s email, like name@example.com.';
    if (plan.tier !== 'starter' && !plan.paidUntil) next.paidUntil = 'Choose the last paid day.';
    else if (plan.tier !== 'starter' && plan.paidUntil < today) next.paidUntil = 'This day has passed.';
    if (Object.keys(next).length > 0) return refuse(next);

    setBusy(true);
    setProblem('');
    const { error } = await browserClient().rpc('admin_create_pharmacy', {
      p_slug: slug,
      p_store_name: name.trim(),
      p_owner_email: owner,
      p_tier: plan.tier,
      p_paid_until: toPlanRow(plan).paid_until,
    });
    if (!error) {
      toast(`${name.trim()} created`);
      return router.push(`/admin/${slug}`);
    }
    setBusy(false);
    if (error.message.includes('pharmacies_slug_key')) return refuse({ address: `“${slug}” is already used. Choose another address.` });
    setProblem(databaseMessage(error));
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="mt-8 space-y-6">
      <Field label="Pharmacy name" hint="As written on the signboard and licence" error={errors.name}>
        {(p) => (
          <input
            {...p}
            className="input"
            autoComplete="off"
            maxLength={200}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              fixed('name');
              if (address === null) fixed('address');
            }}
          />
        )}
      </Field>
      <Field
        label="Web address"
        hint={slug ? `The page will be /site/${slug}. This can’t be changed later, because printed QR signs point to it.` : 'English letters and numbers. This can’t be changed later.'}
        error={errors.address}
      >
        {(p) => (
          <input
            {...p}
            className="input"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={50}
            value={address ?? slug}
            onChange={(e) => {
              setAddress(e.target.value);
              fixed('address');
            }}
          />
        )}
      </Field>
      <Field label="Owner’s email" hint="Only this address can join as the owner. Check it with them." error={errors.email}>
        {(p) => (
          <input
            {...p}
            type="email"
            className="input"
            autoComplete="off"
            maxLength={160}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              fixed('email');
            }}
          />
        )}
      </Field>
      <PlanFields
        plan={plan}
        today={today}
        error={errors.paidUntil}
        onChange={(next) => {
          setPlan(next);
          fixed('paidUntil');
        }}
      />
      {problem && (
        <Note tone="bad" role="alert">
          {problem}
        </Note>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating' : 'Create the pharmacy'}
        </button>
        <Link href="/admin" className="btn btn-text">
          Cancel
        </Link>
      </div>
    </form>
  );
}
