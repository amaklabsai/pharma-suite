import 'server-only';
import type { ColumnMatch } from './stock-file';
import { serverClient } from './supabase/server';

/** Years of weekly updates. Older ones are kept too, just not shown. */
export const HISTORY_SHOWN = 500;

export interface StockUpdate {
  id: number;
  kind: 'file' | 'check';
  actor_name: string;
  checked_by: string;
  medicine_count: number;
  file_name: string;
  added: number;
  updated: number;
  sold_out: number;
  removed: number;
  left_out: number;
  /** A copy of the list as it was checked can be downloaded. */
  has_list: boolean;
  created_at: string;
}

export async function getStockHistory(pharmacyId: string): Promise<StockUpdate[]> {
  const { data, error } = await (await serverClient())
    .from('stock_updates')
    .select('id, kind, actor_name, checked_by, medicine_count, file_name, added, updated, sold_out, removed, left_out, has_list, created_at')
    .eq('pharmacy_id', pharmacyId)
    .order('created_at', { ascending: false })
    .limit(HISTORY_SHOWN)
    .overrideTypes<StockUpdate[], { merge: false }>();
  if (error) throw new Error(`Could not read the stock history: ${error.message}`);
  return data;
}

/** How the last files were read, newest first. Without them the person only has to match the columns again. */
export async function getEarlierMatches(pharmacyId: string): Promise<ColumnMatch[]> {
  const { data, error } = await (await serverClient())
    .from('stock_updates')
    .select('matching')
    .eq('pharmacy_id', pharmacyId)
    .not('matching', 'is', null)
    .order('created_at', { ascending: false })
    .limit(10)
    .overrideTypes<{ matching: ColumnMatch }[], { merge: false }>();
  if (error) console.error(`Could not read how earlier files were matched: ${error.message}`);
  return (data ?? []).map((r) => r.matching);
}
