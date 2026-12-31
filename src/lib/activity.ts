import 'server-only';
import type { ActivityItem } from '@/components/dashboard/ActivityView';
import { formatDateTimeIST } from './compliance';
import { serverClient } from './supabase/server';

/** Older changes are kept too, just not shown. */
export const ACTIVITY_SHOWN = 500;

/** Two kinds of entry list the changed columns, like licence_title. */
export const inWords = (action: string, summary: string) => (/^(STORE|PHARMACIST)_UPDATED$/.test(action) ? summary.replaceAll('_', ' ') : summary);

/** The others point to things people never see a number for. */
const HAS_REFERENCE = new Set(['stock', 'inquiry', 'rx_order']);

/** What was done at a pharmacy, newest first. */
export async function getActivity(pharmacyId: string, limit = ACTIVITY_SHOWN): Promise<ActivityItem[]> {
  const { data, error } = await (await serverClient())
    .from('activity_log')
    .select('id, actor_name, action, entity_type, entity_id, summary, created_at')
    .eq('pharmacy_id', pharmacyId)
    .order('id', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not read the activity: ${error.message}`);
  return data.map((e) => ({
    id: String(e.id),
    text: inWords(e.action, e.summary),
    about: HAS_REFERENCE.has(e.entity_type) ? e.entity_id : '',
    when: formatDateTimeIST(e.created_at),
    who: e.actor_name,
  }));
}
