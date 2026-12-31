'use client';

import React, { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Prescriptions } from '@/components/dashboard/Prescriptions';
import type { OrderStore } from '@/components/dashboard/record-stores';
import { Note } from '@/components/ui';
import { ORDER_SELECT, toOrder } from '@/lib/customer-records';
import { CLOSED_SHOWN, OPEN_SHOWN, STALE, shownNotice } from '@/lib/list-limits';
import { toMedicine, type MedicineRow } from '@/lib/medicines';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { ListState } from './ListState';
import { useFresh } from './use-fresh';

interface Props {
  pharmacyId: string;
  slug: string;
  district: string;
  rxEmail: string;
  signer: OrderStore['signer'];
}

/** Delivery orders from the public page. The database checks again before anything is approved. */
export function PharmacyOrders({ pharmacyId, slug, district, rxEmail, signer }: Props) {
  const router = useRouter();
  const read = useCallback(async () => {
    const db = browserClient();
    const rows = () => db.from('rx_orders').select(ORDER_SELECT).eq('pharmacy_id', pharmacyId).order('created_at', { ascending: false });
    const [waiting, closed] = await Promise.all([
      rows().eq('verification_status', 'pending').limit(OPEN_SHOWN),
      rows().neq('verification_status', 'pending').limit(CLOSED_SHOWN),
    ]);
    if (waiting.error || closed.error) return null;

    // What the law says about a medicine may have changed since it was ordered.
    const orders = [...waiting.data, ...closed.data].map(toOrder);
    const ids = [...new Set(orders.filter((o) => o.verificationStatus === 'pending').flatMap((o) => o.items.map((i) => i.medicineId)))];
    const parts = await Promise.all(
      Array.from({ length: Math.ceil(ids.length / 100) }, (_, n) =>
        db
          .from('medicines')
          .select('id, schedule_class, is_banned_fdc, is_pregabalin, is_alcohol_gt_12_pct_gt_30ml')
          .in('id', ids.slice(n * 100, n * 100 + 100))
          .overrideTypes<MedicineRow[], { merge: false }>()
      )
    );
    if (parts.some((p) => p.error)) return null;
    return { orders, medicines: parts.flatMap((p) => p.data ?? []).map(toMedicine), notice: shownNotice(waiting.data.length, closed.data.length) };
  }, [pharmacyId]);
  const { data, failed, load } = useFresh(read);

  if (!data) return <ListState what="orders" failed={failed} onRetry={() => void load()} />;
  return (
    <>
      {failed && (
        <Note tone="warn" role="status" className="mb-6">
          {STALE}
        </Note>
      )}
      <Prescriptions
        store={{
          ...data,
          district,
          rxEmail,
          signer,
          needsFile: true,
          readFile: async ({ rxUploadPath }) => {
            if (!rxUploadPath) return 'missing';
            const { data: file, error } = await browserClient().storage.from('prescriptions').download(rxUploadPath);
            if (error) return /not found/i.test(error.message) ? 'missing' : 'failed';
            return { url: URL.createObjectURL(file), image: file.type.startsWith('image/') };
          },
          review: async (o, decision, checks, reason) => {
            const { error } = await browserClient().rpc('review_order', { p_order: o.id, p_decision: decision, p_checklist: checks, p_reason: reason });
            // Someone else may have decided it, so look again either way.
            await load();
            router.refresh();
            return error && databaseMessage(error);
          },
          memoHref: (o) => `/pharmacies/${slug}/orders/${o.id}`,
        }}
      />
    </>
  );
}
