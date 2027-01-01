import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getMembership, getMemberships, requireUser } from './access';
import { PHARMACIST_COLUMNS, STORE_COLUMNS, fromRow, type PharmacistDetails, type Row, type StoreDetails } from './details';
import { hasTier } from './compliance';
import { TERMS_VERSION } from './medicine-terms';
import { indianDate } from './plan-dates';
import { serverClient } from './supabase/server';
import type { PackageTier } from './types';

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
  /** Who last checked the stock list. Empty until then. */
  stockConfirmedBy: string;
  audit: { checks: Record<string, boolean>; signedAt: string | null };
}

export async function getDetails(pharmacyId: string): Promise<Details> {
  const db = await serverClient();
  const [store, pharmacist, medicines] = await Promise.all([
    db
      .from('store_profiles')
      .select([...Object.values(STORE_COLUMNS), 'stock_last_updated_at', 'stock_confirmed_by', 'dark_pattern_audit_state', 'dark_pattern_audit_completed_at'].join(', '))
      .eq('pharmacy_id', pharmacyId)
      .single()
      .overrideTypes<Row & { dark_pattern_audit_state: Record<string, boolean> }, { merge: false }>(),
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
    stockConfirmedBy: String(store.data.stock_confirmed_by),
    audit: { checks: store.data.dark_pattern_audit_state, signedAt: store.data.dark_pattern_audit_completed_at as string | null },
  };
}

/** How many medicines need someone to look at them. */
export async function getStockProblems(pharmacyId: string, confirmedAt: string, hospital: boolean) {
  const db = await serverClient();
  const count = () => db.from('medicines').select('id', { count: 'exact', head: true }).eq('pharmacy_id', pharmacyId);
  const today = indianDate();
  const inDate = `best_before_date.is.null,best_before_date.gte.${today}`;
  const none = { count: 0, error: null };
  const [edited, expired, breaking, unpriced] = await Promise.all([
    confirmedAt ? count().gt('updated_at', confirmedAt) : none,
    count().lt('best_before_date', today),
    // Nothing else that breaks a rule can be saved. A banned combination can, so it isn't put on sale by mistake.
    count().eq('is_banned_fdc', true).or(inDate),
    hospital ? count().eq('is_banned_fdc', false).or(inDate).or('ptr.is.null,selling_price.is.null,manufacturer.eq.""') : none,
  ]);
  const error = edited.error ?? expired.error ?? breaking.error ?? unpriced.error;
  if (error) throw new Error(`Could not count the medicines to look at: ${error.message}`);
  return { edited: edited.count ?? 0, expired: expired.count ?? 0, breaking: breaking.count ?? 0, unpriced: unpriced.count ?? 0 };
}

/** When the stock list was last checked against the shelf, empty until then, and whether customers see hospital prices. */
export async function getStockSettings(pharmacyId: string): Promise<{ confirmedAt: string; hospital: boolean }> {
  const { data, error } = await (await serverClient()).from('store_profiles').select('stock_last_updated_at, hospital_ptr_ptc_mode').eq('pharmacy_id', pharmacyId).single();
  if (error) throw new Error(`Could not read when the stock was checked: ${error.message}`);
  return { confirmedAt: data.stock_last_updated_at ?? '', hospital: data.hospital_ptr_ptc_mode };
}

export interface SuggestionState {
  /** The owner agreed to the terms as they are now. */
  accepted: boolean;
  /** The details the register of sub-licences needs are there. */
  ready: boolean;
  /** The day the medicine list is from. Empty before the first one. */
  listDay: string;
}

/** Whether the medicine form may suggest medicines to this pharmacy. The database checks it again. */
export async function getSuggestionState(pharmacyId: string): Promise<SuggestionState> {
  const db = await serverClient();
  const [agreement, store, list] = await Promise.all([
    db.from('medicine_list_agreements').select('terms_version').eq('pharmacy_id', pharmacyId).eq('terms_version', TERMS_VERSION).maybeSingle(),
    db.from('store_profiles').select('licence_holder_name, premises_address').eq('pharmacy_id', pharmacyId).single(),
    db.from('medicine_list_versions').select('source_day').order('id', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const error = agreement.error ?? store.error ?? list.error;
  if (error) throw new Error(`Could not read the terms for suggestions: ${error.message}`);
  return {
    accepted: agreement.data !== null,
    ready: Boolean(store.data?.licence_holder_name.trim() && store.data.premises_address.trim()),
    listDay: list.data?.source_day ?? '',
  };
}

export interface Waiting {
  /** Not answered yet, and how many of those are complaints. Null when this pharmacy has no use for the page. */
  questions: { new: number; complaints: number } | null;
  /** Not checked yet. */
  orders: { new: number } | null;
}

/** What customers sent that nobody has looked at. A package that no longer includes a page still shows it while it holds records. */
export const getWaiting = cache(async (pharmacyId: string, tier: PackageTier): Promise<Waiting> => {
  const db = await serverClient();
  const count = async (table: 'inquiries' | 'rx_orders', match: Record<string, string> = {}) => {
    const { count: n, error } = await db.from(table).select('id', { count: 'exact', head: true }).match({ pharmacy_id: pharmacyId, ...match });
    // The rest of the page matters more than a number in the menu.
    if (error) console.error(`Could not count ${table}: ${error.message}`);
    return n ?? 0;
  };
  const [fresh, complaints, orders, anyQuestion, anyOrder] = await Promise.all([
    count('inquiries', { status: 'new' }),
    count('inquiries', { status: 'new', topic: 'complaint' }),
    count('rx_orders', { verification_status: 'pending' }),
    hasTier(tier, 'growth') || count('inquiries'),
    hasTier(tier, 'pro') || count('rx_orders'),
  ]);
  return { questions: anyQuestion ? { new: fresh, complaints } : null, orders: anyOrder ? { new: orders } : null };
});
