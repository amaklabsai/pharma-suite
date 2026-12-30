'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, focusFirstError, useToast } from '@/components/ui';
import { countLabel } from '@/lib/compliance';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** Joins every pharmacy that invited this email. Someone who already works at one is not asked for a name again. */
export function JoinPharmacy({ email, knownName }: { email: string; knownName?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [nothing, setNothing] = useState(false);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    const who = knownName ?? name.trim();
    if (who.length < 2) {
      setError('Enter your name.');
      return focusFirstError();
    }
    setBusy(true);
    setNothing(false);
    setError('');
    const { data, error: refused } = await browserClient().rpc('accept_invitations', { p_display_name: who });
    setBusy(false);
    if (refused) {
      setError(databaseMessage(refused));
      return focusFirstError();
    }
    if (data === 0) return setNothing(true);
    toast(`Joined ${countLabel(data as number, 'pharmacy', 'pharmacies')}`);
    router.refresh();
  };

  const none = nothing && (
    <Note tone="warn" role="status" className="mt-5">
      No open invitation for <span className="font-medium">{email}</span>. Ask the owner to invite this exact address. An invitation lasts 14 days.
    </Note>
  );

  if (knownName) {
    return (
      <div className="mt-8">
        <button type="button" className="btn btn-soft" disabled={busy} onClick={() => void join()}>
          {busy ? 'Checking' : 'Check for a new invitation'}
        </button>
        {error && (
          <Note tone="bad" role="alert" className="mt-5">
            {error}
          </Note>
        )}
        {none}
      </div>
    );
  }
  return (
    <form
      noValidate
      className="mt-7 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void join();
      }}
    >
      <Field label="Your name" error={error} hint="Your colleagues see it next to the changes you make.">
        {(p) => (
          <input
            {...p}
            className="input"
            autoComplete="name"
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
          />
        )}
      </Field>
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy ? 'Checking' : 'Join my pharmacy'}
      </button>
      {none}
    </form>
  );
}
