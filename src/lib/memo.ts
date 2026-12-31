import 'server-only';
import { ORDER_SELECT, toOrder } from './customer-records';
import { financialYear } from './plan-dates';
import { serverClient } from './supabase/server';
import type { RxOrderRecord } from './types';

/** Null when this pharmacy has no approved order with this id. */
export async function getMemo(pharmacyId: string, orderId: string): Promise<{ order: RxOrderRecord; count: number } | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(orderId)) return null;
  const db = await serverClient();
  const { data, error } = await db.from('rx_orders').select(ORDER_SELECT).eq('pharmacy_id', pharmacyId).eq('id', orderId).eq('verification_status', 'approved').maybeSingle();
  if (error) throw new Error(`Could not read the order: ${error.message}`);
  if (!data) return null;

  const order = toOrder(data);
  const earlier = await db
    .from('rx_orders')
    .select('id', { count: 'exact', head: true })
    .eq('pharmacy_id', pharmacyId)
    .eq('verification_status', 'approved')
    .gte('verified_at', financialYear(order.verifiedAt!).start)
    .lt('verified_at', order.verifiedAt!);
  if (earlier.error || earlier.count === null) throw new Error(`Could not number the memo: ${earlier.error?.message}`);

  // The rate may have been missing when it was ordered and added since.
  const untaxed = order.items.filter((i) => i.gstRate == null).map((i) => i.medicineId);
  if (untaxed.length > 0) {
    const now = await db.from('medicines').select('id, gst_rate, hsn_code').in('id', untaxed);
    if (now.error) throw new Error(`Could not read the GST rates: ${now.error.message}`);
    order.items = order.items.map((i) => {
      const m = i.gstRate == null && now.data.find((x) => x.id === i.medicineId);
      return m ? { ...i, gstRate: m.gst_rate, hsnCode: m.hsn_code } : i;
    });
  }
  return { order, count: earlier.count + 1 };
}
