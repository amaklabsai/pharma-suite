'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Note, useToast } from '@/components/ui';
import { countLabel, formatCount, formatDateIN } from '@/lib/compliance';
import { LIST_FILES, readMedicineList } from '@/lib/medicine-list';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';
import { unzipText } from '@/lib/unzip';

/** Small enough for one request to be saved well inside the database's time limit. */
const PART = 2000;
const AT_ONCE = 4;

type Package = ReturnType<typeof readMedicineList>;

/** Reads the government's package in the browser and sends the medicines in parts. The old list is used until the last one arrives. */
export function MedicineListUpload({ current }: { current: number }) {
  const router = useRouter();
  const toast = useToast();
  const [ready, setReady] = useState<Package | null>(null);
  const [problem, setProblem] = useState('');
  const [reading, setReading] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const sending = sent !== null;

  const choose = async (file: File | undefined) => {
    setReady(null);
    setProblem('');
    if (!file) return;
    setReading(true);
    try {
      setReady(readMedicineList(await unzipText(await file.arrayBuffer(), LIST_FILES)));
    } catch (e) {
      setProblem((e as Error).message);
    }
    setReading(false);
  };

  const send = async ({ medicines, sourceDay }: Package) => {
    setProblem('');
    setSent(0);
    const db = browserClient();
    const { data: version, error } = await db.rpc('admin_start_medicine_list', { p_source_day: sourceDay });
    let refused = error;
    let next = 0;
    const worker = async () => {
      while (!refused && next < medicines.length) {
        const part = medicines.slice(next, next + PART);
        next += PART;
        const { error: failed } = await db.rpc('admin_add_to_medicine_list', {
          p_version: version,
          p_rows: part.map((m) => [m.name, m.genericName, m.manufacturer, m.dosageForm, m.strength]),
        });
        if (failed) refused ??= failed;
        else setSent((n) => (n ?? 0) + part.length);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    refused ??= (await db.rpc('admin_finish_medicine_list', { p_version: version, p_entries: medicines.length })).error;
    setSent(null);
    if (refused) return setProblem(`${databaseMessage(refused)} The list in use has not changed.`);
    setReady(null);
    toast('The new list is in use');
    router.refresh();
  };

  const smaller = ready !== null && ready.medicines.length < current * 0.8;
  return (
    <div className="mt-5 max-w-xl space-y-5">
      <Field label="Flat Files Package" hint="The zip file, exactly as you downloaded it.">
        {(p) => <input {...p} type="file" accept=".zip" className="input py-2.5" disabled={sending || reading} onChange={(e) => void choose(e.target.files?.[0])} />}
      </Field>
      <div role="status">
        {reading && <p className="text-muted">Reading the package…</p>}
        {ready && !sending && (
          <Note tone={smaller ? 'warn' : 'plain'}>
            {countLabel(ready.medicines.length, 'medicine')}, up to {formatDateIN(ready.sourceDay)}.
            {ready.leftOut > 0 && ` ${formatCount(ready.leftOut)} left out because their details are incomplete.`}
            {smaller && ` The list in use has ${formatCount(current)}, so check that this is the right package.`}
          </Note>
        )}
      </div>
      {ready && sending && (
        <div>
          <p>
            Sending {formatCount(sent)} of {formatCount(ready.medicines.length)}. Keep this page open.
          </p>
          <progress className="mt-2 h-2 w-full accent-blue" value={sent} max={ready.medicines.length} aria-label="Medicines sent" />
        </div>
      )}
      {problem && (
        <Note tone="bad" role="alert">
          {problem}
        </Note>
      )}
      <button type="button" className="btn btn-primary" disabled={!ready || sending} aria-busy={sending} onClick={() => ready && void send(ready)}>
        Use this list
      </button>
    </div>
  );
}
