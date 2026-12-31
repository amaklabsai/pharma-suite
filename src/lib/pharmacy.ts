import 'server-only';
import { redirect } from 'next/navigation';
import { getMembership, getMemberships, requireUser } from './access';
import { PHARMACIST_COLUMNS, STORE_COLUMNS, fromRow, type PharmacistDetails, type Row, type StoreDetails } from './details';
import { serverClient } from './supabase/server';

/** Every page under /pharmacies/<address> calls this first. No membership means show NoAccess. */
export async function openPharmacy(slug: string, page = '') {
  const user = await requireUser(`/pharmacies/${slug}${page}`);
  const membership = await getMembership(slug);
  // Probably just invited and following a link: they have to join first.
  if (!membership && (await getMemberships()).length === 0) redirect('/pharmacies');
  return { user, membership };
}

export interface Details {
  store: StoreDetails & { stockLastUpdatedAt: string };
  pharmacist: PharmacistDetails;
  /** Path of the photo in its bucket. Empty when there is none. */
  photoPath: string;
  medicineCount: number;
}

export async function getDetails(pharmacyId: string): Promise<Details> {
  const db = await serverClient();
  const [store, pharmacist, medicines] = await Promise.all([
    db
      .from('store_profiles')
      .select([...Object.values(STORE_COLUMNS), 'stock_last_updated_at'].join(', '))
      .eq('pharmacy_id', pharmacyId)
      .single()
      .overrideTypes<Row, { merge: false }>(),
    db
      .from('pharmacists')
      .select([...Object.values(PHARMACIST_COLUMNS), 'photo_path'].join(', '))
      .eq('pharmacy_id', pharmacyId)
      .single()
      .overrideTypes<Row, { merge: false }>(),
    db.from('medicines').select('id', { count: 'exact', head: true }).eq('pharmacy_id', pharmacyId),
  ]);
  const error = store.error ?? pharmacist.error ?? medicines.error;
  if (error || !store.data || !pharmacist.data) throw new Error(`Could not read the pharmacy’s details: ${error?.message}`);

  const photoPath = String(pharmacist.data.photo_path);
  return {
    store: {
      ...(fromRow(store.data, STORE_COLUMNS) as unknown as StoreDetails),
      stockLastUpdatedAt: String(store.data.stock_last_updated_at ?? ''),
    },
    pharmacist: {
      ...(fromRow(pharmacist.data, PHARMACIST_COLUMNS) as unknown as PharmacistDetails),
      photoUrl: photoPath ? db.storage.from('pharmacist-photos').getPublicUrl(photoPath).data.publicUrl : null,
    },
    photoPath,
    medicineCount: medicines.count ?? 0,
  };
}

/** When the stock list was last checked against the shelf. Empty until then. */
export async function getStockDate(pharmacyId: string): Promise<string> {
  const { data, error } = await (await serverClient()).from('store_profiles').select('stock_last_updated_at').eq('pharmacy_id', pharmacyId).single();
  if (error) throw new Error(`Could not read when the stock was checked: ${error.message}`);
  return data.stock_last_updated_at ?? '';
}
