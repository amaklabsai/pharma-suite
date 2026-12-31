'use client';

import React, { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Inquiries } from '@/components/dashboard/Inquiries';
import { Note } from '@/components/ui';
import { INQUIRY_SELECT, toInquiry } from '@/lib/customer-records';
import { CLOSED_SHOWN, OPEN_SHOWN, STALE, shownNotice } from '@/lib/list-limits';
import { saveMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { ListState } from './ListState';
import { useFresh } from './use-fresh';

/** Questions from the public page. Answering them stays possible after a plan ends. */
export function PharmacyQuestions({ pharmacyId }: { pharmacyId: string }) {
  const router = useRouter();
  const read = useCallback(async () => {
    const rows = () => browserClient().from('inquiries').select(INQUIRY_SELECT).eq('pharmacy_id', pharmacyId).order('created_at', { ascending: false });
    const [open, closed] = await Promise.all([
      rows().in('status', ['new', 'contacted']).limit(OPEN_SHOWN),
      rows().in('status', ['resolved', 'withdrawn']).limit(CLOSED_SHOWN),
    ]);
    if (open.error || closed.error) return null;
    return { inquiries: [...open.data, ...closed.data].map(toInquiry), notice: shownNotice(open.data.length, closed.data.length) };
  }, [pharmacyId]);
  const { data, failed, load } = useFresh(read);

  if (!data) return <ListState what="questions" failed={failed} onRetry={() => void load()} />;
  return (
    <>
      {failed && (
        <Note tone="warn" role="status" className="mb-6">
          {STALE}
        </Note>
      )}
      <Inquiries
        store={{
          ...data,
          setStatus: async (i, status) => {
            const { data: saved, error } = await browserClient().from('inquiries').update({ status }).eq('id', i.id).select('id');
            if (error) return saveMessage(error);
            await load();
            router.refresh();
            // A refused change matches no rows and gives no error.
            return saved.length > 0 ? null : 'Nothing was saved. This person may have withdrawn their consent.';
          },
        }}
      />
    </>
  );
}
