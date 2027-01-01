'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Stock } from '@/components/dashboard/Stock';
import { Empty } from '@/components/ui';
import { MEDICINE_SELECT, brokenRule, changedColumns, toMedicine, type MedicineRow } from '@/lib/medicines';
import { readMedicines } from '@/lib/read-medicines';
import { saveMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { LIST_CREDIT, type ListedMedicine } from '@/lib/medicine-list';
import type { SuggestionState } from '@/lib/pharmacy';
import type { ColumnMatch } from '@/lib/stock-file';
import type { MedicineItem } from '@/lib/types';
import { SuggestionTerms } from './SuggestionTerms';

const message = (error: Parameters<typeof saveMessage>[0]) => brokenRule(error.message) ?? saveMessage(error);

interface Props {
  pharmacyId: string;
  confirmedAt: string;
  hospital: boolean;
  checker: string;
  locked?: string;
  historyHref: string;
  earlier: ColumnMatch[];
  suggestions: SuggestionState;
  owner: boolean;
  storeHref: string;
}

/** The stock screens, kept in the database. It checks again who may do what. */
export function PharmacyStock({ pharmacyId, confirmedAt, hospital, checker, locked, historyHref, earlier, suggestions, owner, storeHref }: Props) {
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
    const rows = await readMedicines(browserClient(), pharmacyId, MEDICINE_SELECT);
    if (rows) show(rows.map(toMedicine));
    else setFailed(true);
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
  const suggest = async (text: string) => {
    const { data } = await browserClient().rpc('suggest_medicines', { p_pharmacy: pharmacyId, p_text: text });
    const rows = (data ?? []) as { name: string; generic_name: string; manufacturer: string; dosage_form: string; strength: string }[];
    return rows.map((r): ListedMedicine => ({
      name: r.name,
      genericName: r.generic_name,
      manufacturer: r.manufacturer,
      dosageForm: r.dosage_form,
      strength: r.strength,
    }));
  };

  return (
    <Stock
      store={{
        medicines,
        confirmedAt: confirmed,
        hospital,
        checker,
        locked,
        historyHref,
        earlier,
        suggestCredit: LIST_CREDIT,
        notice: !suggestions.accepted && suggestions.listDay && !locked && (
          <SuggestionTerms pharmacyId={pharmacyId} owner={owner} ready={suggestions.ready} storeHref={storeHref} />
        ),
        suggest: suggestions.accepted ? suggest : undefined,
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
        importList: async (items, removed, file) => {
          const saved = new Map(current.current.map((m) => [m.id, m]));
          const rows = items
            .map((item) => {
              const row = changedColumns(item, saved.get(item.id));
              return saved.has(item.id) ? Object.keys(row).length > 0 && { ...row, id: item.id } : row;
            })
            .filter((row) => row !== false);
          const { error } = await browserClient().rpc('import_stock', {
            p_pharmacy: pharmacyId,
            p_rows: rows,
            p_remove: removed.map((m) => m.id),
            p_file: { name: file.name, columns: file.columns, left_out: file.leftOut },
          });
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
