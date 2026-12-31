import type { SupabaseClient } from '@supabase/supabase-js';
import type { MedicineRow } from './medicines';

/** The API returns at most 1,000 rows at a time, so a long list comes in parts. Null when any part fails. */
export async function readMedicines(db: SupabaseClient, pharmacyId: string, columns: string): Promise<MedicineRow[] | null> {
  const rows: MedicineRow[] = [];
  let total: number | null = null;
  for (;;) {
    let query = db
      .from('medicines')
      .select(columns, total === null ? { count: 'exact' } : undefined)
      .eq('pharmacy_id', pharmacyId)
      .order('id')
      .limit(1000);
    if (rows.length > 0) query = query.gt('id', rows[rows.length - 1].id);
    const { data, error, count } = await query.overrideTypes<MedicineRow[], { merge: false }>();
    if (error) return null;
    total ??= count ?? 0;
    rows.push(...data);
    if (data.length === 0 || rows.length >= total) return rows;
  }
}
