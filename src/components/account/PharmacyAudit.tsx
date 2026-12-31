'use client';

import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AuditView } from '@/components/dashboard/AuditView';
import { databaseMessage, saveMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

interface Props {
  pharmacyId: string;
  home: string;
  saved: Record<string, boolean>;
  signedAt: string | null;
  locked?: string;
}

/** Each tick is kept, so the list can be finished another day. The database checks all 13 again before it signs. */
export function PharmacyAudit({ pharmacyId, ...rest }: Props) {
  const router = useRouter();
  // Ticks are saved one after the other, or an older one could land last.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const keep = async (checks: Record<string, boolean>) => {
    const { data, error } = await browserClient().from('store_profiles').update({ dark_pattern_audit_state: checks }).eq('pharmacy_id', pharmacyId).select('pharmacy_id');
    if (error) return saveMessage(error);
    // A refused change matches no rows and gives no error.
    return data.length > 0 ? null : 'Nothing was saved. The plan may have ended, or you are no longer an owner.';
  };

  return (
    <AuditView
      {...rest}
      onTick={(checks) => {
        const saved = queue.current.then(() => keep(checks));
        queue.current = saved.catch(() => null);
        return saved;
      }}
      onSign={async (checks) => {
        await queue.current;
        const { error } = await browserClient().rpc('sign_yearly_audit', { p_pharmacy: pharmacyId, p_checks: checks });
        if (error) return databaseMessage(error);
        router.refresh();
        return null;
      }}
    />
  );
}
