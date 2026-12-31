'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, focusFirstError, useToast } from '@/components/ui';
import { countLabel } from '@/lib/compliance';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** Joins every pharmacy that invited this person. Someone who already works at one is not asked for a name again. */
export function JoinPharmacy({ knownName }: { knownName?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const join = async () => {
    const who = knownName ?? name.trim();
    if (who.length < 2) {
      setError('Enter your name.');
      return focusFirstError();
    }
    setBusy(true);
    setError('');
    const { data, error: refused } = await browserClient().rpc('accept_invitations', { p_display_name: who });
    setBusy(false);
    if (refused || data === 0) {
      setError(refused ? databaseMessage(refused) : 'The invitation has ended. Ask the owner for a new one.');
      return focusFirstError();
    }
    toast(`Joined ${countLabel(data as number, 'pharmacy', 'pharmacies')}`);
    router.refresh();
  };

  return (
    <form
      noValidate
      className="mt-4 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void join();
      }}
    >
      {knownName ? (
        error && (
          <Note tone="bad" role="alert">
            {error}
          </Note>
        )
      ) : (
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
      )}
      <button type="submit" className={knownName ? 'btn btn-primary' : 'btn btn-primary w-full'} disabled={busy}>
        {busy ? 'Joining' : 'Join'}
      </button>
    </form>
  );
}
