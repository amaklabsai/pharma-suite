'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Stock } from '@/components/dashboard/Stock';
import { Empty } from '@/components/ui';
import { MEDICINE_SELECT, brokenRule, changedColumns, toMedicine, type MedicineRow } from '@/lib/medicines';
import { saveMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import type { MedicineItem } from '@/lib/types';

const message = (error: Parameters<typeof saveMessage>[0]) => brokenRule(error.message) ?? saveMessage(error);

/** The API returns at most 1,000 rows at a time, so a long list comes in parts. Null when any part fails. */
async function readList(pharmacyId: string): Promise<MedicineItem[] | null> {
  const items: MedicineItem[] = [];
  let total: number | null = null;
  for (;;) {
    let query = browserClient()
      .from('medicines')
      .select(MEDICINE_SELECT, total === null ? { count: 'exact' } : undefined)
      .eq('pharmacy_id', pharmacyId)
      .order('id')
      .limit(1000);
    if (items.length > 0) query = query.gt('id', items[items.length - 1].id);
    const { data, error, count } = await query.overrideTypes<MedicineRow[], { merge: false }>();
    if (error) return null;
    total ??= count ?? 0;
    items.push(...data.map(toMedicine));
    if (data.length === 0 || items.length >= total) return items;
  }
}

interface Props {
  pharmacyId: string;
  confirmedAt: string;
  checker: string;
  locked?: string;
}

/** The stock screens, kept in the database. It checks again who may do what. */
export function PharmacyStock({ pharmacyId, confirmedAt, checker, locked }: Props) {
  const router = useRouter();
  const [medicines, setMedicines] = useState<MedicineItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmed, setConfirmed] = useState(confirmedAt);
  // An "Undo" can be pressed long after the screen it came from was drawn, so it needs the list as it is now.
  const current = useRef<MedicineItem[]>([]);

  const show = useCallback((next: MedicineItem[]) => {
    current.current = next;
    setMedicines(next);
  }, []);
  const load = useCallback(async () => {
    setFailed(false);
    const list = await readList(pharmacyId);
    if (list) show(list);
    else setFailed(true);
    return list !== null;
  }, [pharmacyId, show]);

  useEffect(() => void load(), [load]);

  if (failed)
    return (
      <Empty
        title="We couldn’t load the stock list"
        action={
          <button type="button" className="btn btn-primary" onClick={() => void load()}>
            Try again
          </button>
        }
      >
        Check your connection, and that you are still signed in.
      </Empty>
    );
  if (!medicines)
    return (
      <div role="status">
        <span className="sr-only">Loading the stock list</span>
        <div className="skeleton h-9 w-40" />
        <div className="skeleton mt-8 h-12" />
        <div className="skeleton mt-6 h-72" />
      </div>
    );

  const table = () => browserClient().from('medicines');

  return (
    <Stock
      store={{
        medicines,
        confirmedAt: confirmed,
        checker,
        locked,
        save: async (item) => {
          const saved = current.current.find((m) => m.id === item.id);
          const row = changedColumns(item, saved);
          if (Object.keys(row).length === 0) return null;
          const { data, error } = await (saved ? table().update(row).eq('id', item.id) : table().insert({ ...row, pharmacy_id: pharmacyId }))
            .select(MEDICINE_SELECT)
            .overrideTypes<MedicineRow[], { merge: false }>();
          if (error) return message(error);
          // A refused change matches no rows and gives no error.
          if (data.length === 0) return 'Nothing was saved. Someone may have removed this medicine, or the plan has ended. Reload the page to see the latest list.';
          const next = toMedicine(data[0]);
          show(saved ? current.current.map((m) => (m.id === next.id ? next : m)) : [next, ...current.current]);
          if (!saved) router.refresh();
          return null;
        },
        remove: async (item) => {
          const { data, error } = await table().delete().eq('id', item.id).select('id');
          if (error) return message(error);
          if (data.length === 0) return 'Nothing was deleted. Someone may have removed it already, or the plan has ended. Reload the page to see the latest list.';
          show(current.current.filter((m) => m.id !== item.id));
          router.refresh();
          return null;
        },
        importList: async (items, removed) => {
          const saved = new Map(current.current.map((m) => [m.id, m]));
          const rows = items
            .map((item) => {
              const row = changedColumns(item, saved.get(item.id));
              return saved.has(item.id) ? Object.keys(row).length > 0 && { ...row, id: item.id } : row;
            })
            .filter((row) => row !== false);
          const { error } = await browserClient().rpc('import_stock', { p_pharmacy: pharmacyId, p_rows: rows, p_remove: removed.map((m) => m.id) });
          if (error) return message(error);
          await load();
          router.refresh();
          return null;
        },
        confirm: async (checkedBy) => {
          const { data, error } = await browserClient().rpc('confirm_stock', { p_pharmacy: pharmacyId, p_checked_by: checkedBy });
          if (error) return message(error);
          setConfirmed(data as string);
          router.refresh();
          return null;
        },
      }}
    />
  );
}
