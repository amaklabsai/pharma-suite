'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Note, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

interface Props {
  pharmacyId: string;
  url: string;
  on: boolean;
  /** The plan is Growth or Pro and paid. */
  included: boolean;
  /** Customers can see the page. */
  live: boolean;
}

/** Gives a pharmacy its own short address, or takes it back. */
export function OwnAddress({ pharmacyId, url, on, included, live }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const address = url.replace(/^https?:\/\//, '');

  const change = async () => {
    setBusy(true);
    setProblem('');
    const { error } = await browserClient().rpc('admin_set_own_address', { p_pharmacy: pharmacyId, p_on: !on });
    setBusy(false);
    if (error) return setProblem(databaseMessage(error));
    toast(on ? 'Own web address is off' : 'Own web address is on');
    router.refresh();
  };

  return (
    <section className="mt-14">
      <h2 className="heading">Own web address</h2>
      <p className="mt-1 max-w-2xl text-muted [overflow-wrap:anywhere]">
        {!on ? (
          <>Opens this pharmacy’s page at {address}. The usual address keeps working, so printed signs stay right.</>
        ) : included && live ? (
          <>
            The page opens at{' '}
            <a href={url} className="link">
              {address}
            </a>
            . The usual address works too.
          </>
        ) : (
          <>
            On, but {included ? 'the page isn’t live' : 'the plan doesn’t include it now'}. Until that changes, {address} leads to the usual address.
          </>
        )}
      </p>
      {!on && !included && <p className="mt-2 font-medium">Comes with Growth and Pro. Change the plan first.</p>}
      {problem && (
        <Note tone="bad" role="alert" className="mt-4">
          {problem}
        </Note>
      )}
      {(on || included) && (
        <button type="button" className={on ? 'btn btn-soft mt-4' : 'btn btn-primary mt-4'} disabled={busy} aria-busy={busy} onClick={() => void change()}>
          {on ? 'Switch off' : 'Switch on'}
        </button>
      )}
    </section>
  );
}
