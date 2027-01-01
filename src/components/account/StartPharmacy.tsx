'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, focusFirstError } from '@/components/ui';
import { loadMeta, reportStart } from '@/lib/ad-measure';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { NO_NAME, NameAndAddress, addressTaken, namingErrors, slugOf, type NamingErrors } from './NameAndAddress';

/** Creates a draft pharmacy on Starter with this person as its owner. */
export function StartPharmacy({ knownName }: { knownName?: string }) {
  const router = useRouter();
  const [me, setMe] = useState(knownName ?? '');
  const [naming, setNaming] = useState(NO_NAME);
  const [errors, setErrors] = useState<NamingErrors & { me?: string }>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  // Ready by the time the form is sent. Does nothing unless they came from an ad and agreed.
  useEffect(() => void loadMeta(), []);

  const refuse = (next: typeof errors) => {
    setErrors(next);
    focusFirstError();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = namingErrors(naming);
    if (me.trim().length < 2) next.me = 'Enter your name.';
    if (Object.keys(next).length > 0) return refuse(next);

    setBusy(true);
    setProblem('');
    const slug = slugOf(naming);
    const { error } = await browserClient().rpc('start_pharmacy', { p_slug: slug, p_store_name: naming.name.trim(), p_display_name: me.trim() });
    // Stays busy until the next page is there, so a second press can't start another pharmacy.
    if (!error) {
      reportStart();
      return router.push(`/pharmacies/${slug}`);
    }
    setBusy(false);
    const taken = addressTaken(error.message, slug);
    if (taken) return refuse({ address: taken });
    setProblem(databaseMessage(error));
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="mt-8 space-y-6">
      {!knownName && (
        <Field label="Your name" hint="Your colleagues see it next to the changes you make." error={errors.me}>
          {(p) => (
            <input
              {...p}
              className="input"
              autoComplete="name"
              maxLength={120}
              value={me}
              onChange={(e) => {
                setMe(e.target.value);
                setErrors({ ...errors, me: undefined });
              }}
            />
          )}
        </Field>
      )}
      <NameAndAddress
        naming={naming}
        errors={errors}
        onChange={(next) => {
          setNaming(next);
          setErrors({ me: errors.me });
        }}
      />
      {problem && (
        <Note tone="bad" role="alert">
          {problem}
        </Note>
      )}
      <div>
        <button type="submit" className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>
          Create my pharmacy
        </button>
        <p className="mt-3 text-[0.9375rem] text-muted">Only for a pharmacy you own or are allowed to set up. We check its licence before the page goes live.</p>
      </div>
    </form>
  );
}
