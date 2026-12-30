'use client';

import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PharmacistForm } from '@/components/dashboard/PharmacistForm';
import { StoreForm } from '@/components/dashboard/StoreForm';
import { PHARMACIST_COLUMNS, STORE_COLUMNS, toRow, type PharmacistDetails, type Row, type StoreDetails } from '@/lib/details';
import { NO_CONNECTION, databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** The database checks again who may do this. It skips rows a person may not touch instead of complaining. */
async function saveRow(table: 'store_profiles' | 'pharmacists', pharmacyId: string, row: Row): Promise<string | null> {
  const { data, error } = await browserClient().from(table).update(row).eq('pharmacy_id', pharmacyId).select('pharmacy_id');
  // Staff and lapsed owners match no rows, so a flat refusal means there is no session.
  if (error?.code === '42501') return 'Nothing was saved, because you are signed out. Sign in again in another tab, then save here.';
  if (error) return databaseMessage(error);
  return data.length > 0 ? null : 'Nothing was saved. The plan may have ended, or you are no longer an owner.';
}

export function StoreDetailsForm({ pharmacyId, saved, locked }: { pharmacyId: string; saved: StoreDetails; locked?: string }) {
  const router = useRouter();
  return (
    <StoreForm
      saved={saved}
      locked={locked}
      onSave={async (changes) => {
        const problem = await saveRow('store_profiles', pharmacyId, toRow(changes, STORE_COLUMNS));
        if (!problem) router.refresh();
        return problem;
      }}
    />
  );
}

interface PharmacistProps {
  pharmacyId: string;
  saved: PharmacistDetails;
  photoPath: string;
  locked?: string;
}

export function PharmacistDetailsForm({ pharmacyId, saved, photoPath, locked }: PharmacistProps) {
  const router = useRouter();
  const current = useRef(photoPath);

  const save = async ({ photoUrl, ...changes }: Partial<PharmacistDetails>) => {
    const row = toRow(changes, PHARMACIST_COLUMNS);
    if (photoUrl === undefined) return saveRow('pharmacists', pharmacyId, row);

    const photos = browserClient().storage.from('pharmacist-photos');
    let path = '';
    if (photoUrl) {
      // A new name each time, so nobody is shown an old copy of the photo.
      path = `${pharmacyId}/${crypto.randomUUID()}.jpg`;
      const { error } = await photos.upload(path, await (await fetch(photoUrl)).blob(), { contentType: 'image/jpeg' });
      if (error) return 'We couldn’t upload the photo, so nothing was saved. Check your connection and that you are still signed in.';
    }
    const problem = await saveRow('pharmacists', pharmacyId, { ...row, photo_path: path });
    // Clear away whichever photo is not in use. With no connection we can't tell which that is, so leave both.
    const unused = problem ? path : current.current;
    if (unused && problem !== NO_CONNECTION) await photos.remove([unused]);
    if (!problem) current.current = path;
    return problem;
  };

  return (
    <PharmacistForm
      saved={saved}
      locked={locked}
      onSave={async (changes) => {
        const problem = await save(changes);
        if (!problem) router.refresh();
        return problem;
      }}
    />
  );
}
