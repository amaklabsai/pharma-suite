'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Note, focusFirstError, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { PlanFields, toPlanRow, type Plan } from './PlanFields';

export function PlanForm({ pharmacyId, saved, today }: { pharmacyId: string; saved: Plan; today: string }) {
  const router = useRouter();
  const toast = useToast();
  const [plan, setPlan] = useState(saved);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const free = plan.tier === 'starter';
  const same = plan.tier === saved.tier && (free || plan.paidUntil === saved.paidUntil);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!free && !plan.paidUntil) {
      setError('Choose the last paid day.');
      return focusFirstError();
    }
    if (!free && plan.paidUntil < today && plan.paidUntil !== saved.paidUntil && !window.confirm('That day has passed, so editing stops at once. Save it?')) return;
    setBusy(true);
    setProblem('');
    const { data, error: refused } = await browserClient()
      .from('plans')
      .update(toPlanRow(plan))
      .eq('pharmacy_id', pharmacyId)
      .select('pharmacy_id');
    setBusy(false);
    // The database skips rows a person may not touch instead of complaining.
    if (refused || data.length === 0) return setProblem(refused ? databaseMessage(refused) : 'Nothing was changed. You may no longer be an admin.');
    toast('Plan saved');
    router.refresh();
  };

  return (
    <form noValidate onSubmit={(e) => void save(e)} className="mt-5 max-w-md space-y-6">
      <PlanFields
        plan={plan}
        today={today}
        from={saved.paidUntil}
        error={error}
        onChange={(next) => {
          setPlan(next);
          setError('');
        }}
      />
      {problem && (
        <Note tone="bad" role="alert">
          {problem}
        </Note>
      )}
      <button type="submit" className="btn btn-primary" disabled={busy || same} aria-busy={busy}>
        Save the plan
      </button>
    </form>
  );
}
