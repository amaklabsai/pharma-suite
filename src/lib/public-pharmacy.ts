import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { PHARMACIST_COLUMNS, STORE_COLUMNS, fromRow, type PharmacistDetails, type Row, type StoreDetails } from './details';
import { PUBLIC_MEDICINE_COLUMNS, packStock, type PackedStock } from './medicines';
import { readMedicines } from './read-medicines';
import { RESERVED_SLUGS } from './slug';
import { requireConfig, supabaseConfig } from './supabase/config';
import type { PackageTier, PharmacistProfile, StoreProfile } from './types';

/** Always a visitor, even when the reader is signed in: a signed-in person can't read other pharmacies. */
function visitorClient() {
  const { url, key } = requireConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // A page taken down must disappear at once, so nothing is kept from one visit to the next.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

export interface PublicPharmacy {
  slug: string;
  tier: PackageTier;
  store: StoreProfile;
  pharmacist: PharmacistProfile;
}

interface Found {
  id: string;
  plans: { tier: PackageTier };
  store_profiles: Row & { dark_pattern_audit_state: Record<string, boolean> };
  pharmacists: Row;
}

const STORE_SELECT = [...Object.values(STORE_COLUMNS), 'stock_last_updated_at', 'dark_pattern_audit_completed_at', 'dark_pattern_audit_state'].join(', ');
const PHARMACIST_SELECT = [...Object.values(PHARMACIST_COLUMNS), 'photo_path'].join(', ');
// Typed as plain text, or TypeScript spends minutes working out what each column could be.
const PAGE_SELECT: string = `id, plans!inner(tier), store_profiles!inner(${STORE_SELECT}), pharmacists!inner(${PHARMACIST_SELECT})`;

/** Null unless the page is live. Drafts, pages taken down and unknown addresses look the same on purpose. */
export const getPublicPharmacy = cache(async (slug: string): Promise<PublicPharmacy | null> => {
  if (!supabaseConfig || RESERVED_SLUGS.has(slug) || !/^[a-z0-9-]{1,50}$/.test(slug)) return null;
  const db = visitorClient();
  const { data, error } = await db
    .from('pharmacies')
    .select(PAGE_SELECT)
    .eq('slug', slug)
    .maybeSingle()
    .overrideTypes<Found, { merge: false }>();
  if (error) throw new Error(`Could not read the public page: ${error.message}`);
  if (!data) return null;

  const { store_profiles: s, pharmacists: p } = data;
  const photoPath = String(p.photo_path);
  return {
    slug,
    tier: data.plans.tier,
    store: {
      ...(fromRow(s, STORE_COLUMNS) as unknown as StoreDetails),
      id: data.id,
      stockLastUpdatedAt: String(s.stock_last_updated_at ?? ''),
      // The database doesn't tell visitors who checked it.
      stockConfirmedBy: '',
      darkPatternAuditCompletedAt: s.dark_pattern_audit_completed_at as string | null,
      darkPatternAuditState: s.dark_pattern_audit_state,
    },
    pharmacist: {
      ...(fromRow(p, PHARMACIST_COLUMNS) as unknown as PharmacistDetails),
      id: data.id,
      photoUrl: photoPath ? db.storage.from('pharmacist-photos').getPublicUrl(photoPath).data.publicUrl : null,
    },
  };
});

/** Null when it could not be read. Never throws, because the page is already on its way to the reader. */
export async function getPublicStock({ slug, store }: PublicPharmacy): Promise<PackedStock | null> {
  try {
    const db = visitorClient();
    const [rows, trade] = await Promise.all([
      readMedicines(db, store.id, PUBLIC_MEDICINE_COLUMNS.join(', ')),
      store.hospitalPtrPtcMode ? readTradePrices(db, slug) : new Map<string, TradePrice>(),
    ]);
    return rows && trade && packStock(rows.map((row) => ({ ...row, ...trade.get(String(row.id)) })));
  } catch {
    return null;
  }
}

type TradePrice = { ptr: number | null; ptc: number | null };

/** The database returns these only when the owner chose to show them. */
async function readTradePrices(db: ReturnType<typeof visitorClient>, slug: string) {
  const prices = new Map<string, TradePrice>();
  let last = '';
  for (;;) {
    let query = db.rpc('hospital_prices', { p_slug: slug }).order('medicine_id').limit(1000);
    if (last) query = query.gt('medicine_id', last);
    const { data, error } = await query;
    if (error) return null;
    const rows = data as (TradePrice & { medicine_id: string })[];
    if (rows.length === 0) return prices;
    for (const { medicine_id, ptr, ptc } of rows) prices.set(medicine_id, { ptr, ptc });
    last = rows[rows.length - 1].medicine_id;
  }
}
