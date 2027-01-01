import 'server-only';
import { redirect } from 'next/navigation';
import { isPlatformAdmin, requireUser } from './access';
import { inWords } from './activity';
import { publicUrl } from './business';
import type { RegisterRow } from './medicine-terms';
import { indianDate, pageState, paidUntil, toIndianDate, type PageRow, type PageState, type PlanRow } from './plan-dates';
import { serverClient } from './supabase/server';
import type { PackageTier } from './types';
import type { Agreed } from '@/components/admin/AgreedPrice';

/** Every page under /admin calls this first. The database refuses everyone else anyway. */
export async function requireAdmin(next: string) {
  const user = await requireUser(next);
  if (!(await isPlatformAdmin())) redirect('/pharmacies');
  return user;
}

export interface AdminRow {
  id: string;
  slug: string;
  storeName: string;
  district: string;
  tier: PackageTier;
  /** Empty for a free plan. */
  paidUntil: string;
  /** Null once the last paid day has passed. Infinity for a free plan. */
  daysLeft: number | null;
  page: PageState;
  /** New, or its licence has changed since it was approved. */
  toCheck: boolean;
  /** Names of the owners who have joined. */
  owners: string[];
  /** Emails of owners invited but not joined yet. */
  invited: string[];
}

interface Row extends PageRow {
  id: string;
  slug: string;
  plans: PlanRow;
  store_profiles: { store_name: string; revenue_district: string };
  members: { display_name: string }[];
  invitations: { email: string }[];
}

/** The most the database sends at once. */
const LIMIT = 1000;

const daysLeft = (plan: PlanRow) => {
  if (!paidUntil(plan)) return Infinity;
  const days = Math.round((Date.parse(paidUntil(plan)) - Date.parse(indianDate())) / 86400000);
  return days < 0 ? null : days;
};

/** One that was taken down waits until it is restored. */
const toCheck = (p: PageRow) => p.sent_at !== null && p.suspended_at === null;

/** Those waiting to be checked come first, the longest wait at the top. Then the newest. */
export async function listPharmacies(): Promise<{ rows: AdminRow[]; total: number }> {
  const { data, count, error } = await (await serverClient())
    .from('pharmacies')
    .select(
      'id, slug, published_at, suspended_at, checked_at, sent_at, plans!inner(tier, paid_until), store_profiles!inner(store_name, revenue_district), members(display_name), invitations(email)',
      { count: 'exact' }
    )
    .eq('members.role', 'owner')
    .eq('invitations.role', 'owner')
    .is('invitations.accepted_at', null)
    .order('sent_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(LIMIT)
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`Could not read the pharmacies: ${error.message}`);
  return {
    total: count ?? data.length,
    rows: [...data.filter(toCheck), ...data.filter((p) => !toCheck(p))].map((p) => ({
      id: p.id,
      slug: p.slug,
      storeName: p.store_profiles.store_name,
      district: p.store_profiles.revenue_district,
      tier: p.plans.tier,
      paidUntil: paidUntil(p.plans),
      daysLeft: daysLeft(p.plans),
      page: pageState(p, p.plans),
      toCheck: toCheck(p),
      owners: p.members.map((m) => m.display_name),
      invited: p.invitations.map((i) => i.email),
    })),
  };
}

interface Detail extends PageRow {
  id: string;
  slug: string;
  created_at: string;
  check_note: string;
  own_address: boolean;
  plans: PlanRow;
  store_profiles: {
    store_name: string;
    licence_title: string;
    form_20_number: string;
    form_21_number: string;
    licence_holder_name: string;
    licensing_authority: string;
    premises_address: string;
    revenue_district: string;
    phone: string;
    email: string;
  };
  pharmacists: { full_name: string; registration_number: string; registration_valid_upto: string | null };
}

export async function getPharmacy(slug: string) {
  const { data, error } = await (await serverClient())
    .from('pharmacies')
    .select(
      `id, slug, created_at, published_at, suspended_at, checked_at, sent_at, check_note, own_address, plans!inner(tier, paid_until),
       store_profiles!inner(store_name, licence_title, form_20_number, form_21_number, licence_holder_name, licensing_authority, premises_address, revenue_district, phone, email),
       pharmacists!inner(full_name, registration_number, registration_valid_upto)`
    )
    .eq('slug', slug)
    .maybeSingle()
    .overrideTypes<Detail, { merge: false }>();
  if (error) throw new Error(`Could not read this pharmacy: ${error.message}`);
  if (!data) return null;
  return { ...data, daysLeft: daysLeft(data.plans), page: pageState(data, data.plans), toCheck: toCheck(data) };
}

/** What this pharmacy was promised, or null. Its owner never sees it. */
export async function getAgreedPrice(pharmacyId: string): Promise<Agreed | null> {
  const { data, error } = await (await serverClient()).from('agreed_prices').select('amount, period, note').eq('pharmacy_id', pharmacyId).maybeSingle();
  if (error) throw new Error(`Could not read the agreed price: ${error.message}`);
  return data;
}

/** The medicine list that is searched now, or null before the first one. */
export async function getMedicineList() {
  const { data, error } = await (await serverClient())
    .from('medicine_list_versions')
    .select('entries, source_day, ready_at')
    .not('ready_at', 'is', null)
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()
    .overrideTypes<{ entries: number; source_day: string; ready_at: string }, { merge: false }>();
  if (error) throw new Error(`Could not read the medicine list: ${error.message}`);
  return data;
}

interface Agreement {
  terms_version: number;
  accepted_name: string;
  accepted_at: string;
  pharmacies: {
    slug: string;
    store_profiles: { store_name: string; licence_holder_name: string; premises_address: string; revenue_district: string; state_name: string; pincode: string };
  };
}

/** Every pharmacy that accepted the terms for medicine suggestions, oldest first, with its details as they are now. */
export async function getRegister(): Promise<RegisterRow[]> {
  const db = await serverClient();
  const found: Agreement[] = [];
  for (let more = true; more; ) {
    const { data, error } = await db
      .from('medicine_list_agreements')
      .select('terms_version, accepted_name, accepted_at, pharmacies!inner(slug, store_profiles!inner(store_name, licence_holder_name, premises_address, revenue_district, state_name, pincode))')
      .order('accepted_at')
      .order('pharmacy_id')
      .range(found.length, found.length + LIMIT - 1)
      .overrideTypes<Agreement[], { merge: false }>();
    if (error) throw new Error(`Could not read the register: ${error.message}`);
    found.push(...data);
    more = data.length === LIMIT;
  }
  return found.map(({ pharmacies: { slug, store_profiles: s }, ...a }) => ({
    storeName: s.store_name,
    licenceHolder: s.licence_holder_name,
    address: [s.premises_address, s.revenue_district, `${s.state_name} ${s.pincode}`.trim()].filter(Boolean).join(', '),
    web: publicUrl(slug),
    acceptedOn: toIndianDate(a.accepted_at),
    acceptedBy: a.accepted_name,
    termsVersion: a.terms_version,
  }));
}

export interface HistoryEntry {
  id: number;
  who: string;
  what: string;
  day: string;
}

/** The latest things done at a pharmacy, newest first. */
export async function getHistory(pharmacyId: string): Promise<HistoryEntry[]> {
  const { data, error } = await (await serverClient())
    .from('activity_log')
    .select('id, actor_name, action, summary, created_at')
    .eq('pharmacy_id', pharmacyId)
    .order('id', { ascending: false })
    .limit(10);
  if (error) throw new Error(`Could not read the history: ${error.message}`);
  return data.map((e) => ({ id: e.id, who: e.actor_name, what: inWords(e.action, e.summary), day: toIndianDate(e.created_at) }));
}
