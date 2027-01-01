import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { PRICE_COLUMNS, STARTING_PRICES, toPrices, type PriceRow, type Prices } from './plans';
import { supabaseConfig } from './supabase/config';
import { serverClient } from './supabase/server';

/**
 * The prices the home page shows. Kept with the page until an admin changes them, so this must not read anything about the visitor.
 * It throws when they can't be read: the last good page then stays up, which is better than a wrong price.
 */
export async function getPrices(): Promise<Prices> {
  if (!supabaseConfig) return STARTING_PRICES;
  const db = createClient(supabaseConfig.url, supabaseConfig.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc('plan_prices').single().overrideTypes<PriceRow, { merge: false }>();
  if (error || !data) throw new Error(`Could not read the plan prices: ${error?.message}`);
  return toPrices(data);
}

export interface PriceList {
  id: number;
  prices: Prices;
  /** Email of the admin who set it. Empty for the first one. */
  setBy: string;
  setAt: string;
}

/** The newest first. Only an admin gets any rows. */
export async function getPriceLists(count: number): Promise<PriceList[]> {
  const { data, error } = await (await serverClient())
    .from('price_lists')
    .select(['id', 'set_by', 'set_at', ...Object.values(PRICE_COLUMNS)].join(', '))
    .order('id', { ascending: false })
    .limit(count)
    .overrideTypes<(PriceRow & { id: number; set_by: string; set_at: string })[], { merge: false }>();
  if (error) throw new Error(`Could not read the price history: ${error.message}`);
  return data.map((row) => ({ id: row.id, prices: toPrices(row), setBy: row.set_by, setAt: row.set_at }));
}
