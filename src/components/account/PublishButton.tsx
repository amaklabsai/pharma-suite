'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Note, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

const ACTIONS = {
  send: { call: 'send_for_check', label: 'Send for checking', done: 'Sent for checking', confirm: '' },
  publish: { call: 'publish_pharmacy', label: 'Publish the page', done: 'Page published', confirm: '' },
  unpublish: {
    call: 'unpublish_pharmacy',
    label: 'Take the page offline',
    done: 'Page taken offline',
    confirm: 'Take the page offline? Customers stop seeing it at once. You can publish it again.',
  },
};

/** The database checks the missing details again, and that the pharmacy was checked, before it publishes. */
export function PublishButton({ pharmacyId, action }: { pharmacyId: string; action: keyof typeof ACTIONS }) {
  const router = useRouter();
  const toast = useToast();
  const [refreshing, startRefresh] = useTransition();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const { call, label, done, confirm } = ACTIONS[action];

  const press = async () => {
    if (confirm && !window.confirm(confirm)) return;
    setWorking(true);
    setProblem('');
    const { error } = await browserClient().rpc(call, { p_pharmacy: pharmacyId });
    setWorking(false);
    if (error) return setProblem(databaseMessage(error));
    toast(done);
    startRefresh(() => router.refresh());
  };

  return (
    <div className="mt-6">
      {problem && (
        <Note tone="bad" role="alert" className="mb-4">
          {problem}
        </Note>
      )}
      <button type="button" className={action === 'unpublish' ? 'btn bg-white hover:bg-[#e9ebef]' : 'btn btn-primary'} disabled={working || refreshing} aria-busy={working || refreshing} onClick={() => void press()}>
        {label}
      </button>
    </div>
  );
}
