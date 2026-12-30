'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Note, useToast } from '@/components/ui';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** The database checks the missing details again before it publishes. */
export function PublishButton({ pharmacyId, live }: { pharmacyId: string; live: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [refreshing, startRefresh] = useTransition();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');

  const press = async () => {
    if (live && !window.confirm('Take the page offline? Customers stop seeing it at once. You can publish it again.')) return;
    setWorking(true);
    setProblem('');
    const { error } = await browserClient().rpc(live ? 'unpublish_pharmacy' : 'publish_pharmacy', { p_pharmacy: pharmacyId });
    setWorking(false);
    if (error) return setProblem(databaseMessage(error));
    toast(live ? 'Page taken offline' : 'Page published');
    startRefresh(() => router.refresh());
  };

  return (
    <div className="mt-6">
      {problem && (
        <Note tone="bad" role="alert" className="mb-4">
          {problem}
        </Note>
      )}
      <button type="button" className={live ? 'btn btn-soft' : 'btn btn-primary'} disabled={working || refreshing} onClick={() => void press()}>
        {live ? 'Take the page offline' : 'Publish the page'}
      </button>
    </div>
  );
}
