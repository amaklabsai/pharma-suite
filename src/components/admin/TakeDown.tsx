'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, focusFirstError, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** Hides a page or brings it back. The owner is shown why it is down. */
export function TakeDown({ pharmacyId, suspended }: { pharmacyId: string; suspended: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError('Say why, in a few words.');
      return focusFirstError();
    }
    setBusy(true);
    const { error: refused } = await browserClient().rpc('admin_set_suspended', {
      p_pharmacy: pharmacyId,
      p_suspended: !suspended,
      p_reason: reason.trim(),
    });
    setBusy(false);
    if (refused) {
      setError(databaseMessage(refused));
      return focusFirstError();
    }
    setReason('');
    toast(suspended ? 'Page restored' : 'Page taken down');
    router.refresh();
  };

  return (
    <section className="mt-14">
      <h2 className="heading">{suspended ? 'Restore the page' : 'Take the page down'}</h2>
      <p className="mt-1 max-w-2xl text-muted">
        {suspended
          ? 'The page and its forms are closed. Restoring puts it back as it was: live if the owner had published it, otherwise a draft.'
          : 'For a fake or unlicensed pharmacy. Customers stop seeing the page at once and the owner can’t undo it. Nothing is deleted.'}
      </p>
      <form noValidate onSubmit={(e) => void submit(e)} className="mt-5 max-w-md">
        <Field label="Reason" error={error} hint={suspended ? 'Kept in the history, which the owner can read.' : 'The owner sees it on their pharmacy page.'}>
          {(p) => (
            <input
              {...p}
              className="input"
              maxLength={300}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
            />
          )}
        </Field>
        <button type="submit" className={suspended ? 'btn btn-primary mt-4' : 'btn btn-danger mt-4'} disabled={busy} aria-busy={busy}>
          {suspended ? 'Restore' : 'Take down'}
        </button>
      </form>
    </section>
  );
}
