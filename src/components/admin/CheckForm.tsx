'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, focusFirstError, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** Approves what is shown on the page, or sends it back. sentAt goes back as it came, so a later change is noticed. */
export function CheckForm({ pharmacyId, sentAt, first, live }: { pharmacyId: string; sentAt: string; first: boolean; live: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null);

  const decide = async (approved: boolean) => {
    if (!approved && reason.trim().length < 3) {
      setError('Say what to fix, in a few words.');
      return focusFirstError();
    }
    if (!approved && live && !window.confirm('Send it back? The page goes offline until the owner fixes it and you approve it.')) return;
    setBusy(approved ? 'approve' : 'return');
    setProblem('');
    const { error: refused } = await browserClient().rpc('admin_check', {
      p_pharmacy: pharmacyId,
      p_sent_at: sentAt,
      p_approved: approved,
      p_reason: reason.trim(),
    });
    setBusy(null);
    if (refused) return setProblem(databaseMessage(refused));
    toast(!approved ? 'Sent back to the owner' : first ? 'Approved, the page is live' : 'Change approved');
    router.refresh();
  };

  return (
    <div className="mt-6">
      {problem && (
        <Note tone="bad" role="alert" className="mb-5">
          {problem}
        </Note>
      )}
      <button type="button" className="btn btn-primary" disabled={busy !== null} aria-busy={busy === 'approve'} onClick={() => void decide(true)}>
        {first ? 'Approve and publish' : 'Approve the change'}
      </button>
      <form
        noValidate
        className="mt-8 max-w-md"
        onSubmit={(e) => {
          e.preventDefault();
          void decide(false);
        }}
      >
        <Field label="Something wrong? Say what to fix" hint="The owner sees this on their pharmacy page." error={error}>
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
        <button type="submit" className="btn btn-soft mt-4" disabled={busy !== null} aria-busy={busy === 'return'}>
          Send it back
        </button>
      </form>
    </div>
  );
}
