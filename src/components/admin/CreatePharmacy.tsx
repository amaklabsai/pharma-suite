'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { NO_NAME, NameAndAddress, addressTaken, namingErrors, slugOf, type NamingErrors } from '@/components/account/NameAndAddress';
import { Field, Note, focusFirstError, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { PlanFields, toPlanRow, type Plan } from './PlanFields';

interface Errors extends NamingErrors {
  email?: string;
  paidUntil?: string;
}

export function CreatePharmacy({ today }: { today: string }) {
  const router = useRouter();
  const toast = useToast();
  const [naming, setNaming] = useState(NO_NAME);
  const [email, setEmail] = useState('');
  const [plan, setPlan] = useState<Plan>({ tier: 'starter', paidUntil: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const owner = email.trim().toLowerCase();

  const refuse = (next: Errors) => {
    setErrors(next);
    focusFirstError();
  };
  const fixed = (key: keyof Errors) => setErrors(({ [key]: _fixed, ...rest }) => rest);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = slugOf(naming);
    const name = naming.name.trim();
    const next: Errors = namingErrors(naming);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(owner)) next.email = 'Enter the owner’s email, like name@example.com.';
    if (plan.tier !== 'starter' && !plan.paidUntil) next.paidUntil = 'Choose the last paid day.';
    else if (plan.tier !== 'starter' && plan.paidUntil < today) next.paidUntil = 'This day has passed.';
    if (Object.keys(next).length > 0) return refuse(next);

    setBusy(true);
    setProblem('');
    const { error } = await browserClient().rpc('admin_create_pharmacy', {
      p_slug: slug,
      p_store_name: name,
      p_owner_email: owner,
      p_tier: plan.tier,
      p_paid_until: toPlanRow(plan).paid_until,
    });
    if (!error) {
      toast(`${name} created`);
      return router.push(`/admin/${slug}`);
    }
    setBusy(false);
    const taken = addressTaken(error.message, slug);
    if (taken) return refuse({ address: taken });
    setProblem(databaseMessage(error));
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="mt-8 space-y-6">
      <NameAndAddress
        naming={naming}
        errors={errors}
        onChange={(next) => {
          setNaming(next);
          setErrors(({ email, paidUntil }) => ({ email, paidUntil }));
        }}
      />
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
