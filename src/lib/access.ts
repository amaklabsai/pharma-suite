import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { coversOwnAddress, hasEnded, pageState, paidUntil, toIndianDate, type PageRow, type PageState, type PlanRow } from './plan-dates';
import { supabaseConfig } from './supabase/config';
import { serverClient } from './supabase/server';
import type { PackageTier } from './types';

export type Role = 'owner' | 'staff';

export interface Membership {
  role: Role;
  isPharmacist: boolean;
  /** The name this person gave when they joined. */
  name: string;
  pharmacy: {
    id: string;
    slug: string;
    storeName: string;
    tier: PackageTier;
    /** Empty for a free plan. */
    paidUntil: string;
    /** The last paid day has passed, so nothing can be edited. */
    lapsed: boolean;
    status: PageState;
    /** The platform has approved it, so the owner can publish it and take it down. */
    checked: boolean;
    /** Something it approved has changed since, and is being looked at again. */
    rechecking: boolean;
    /** Why it was sent back. Empty once the owner sends it again. */
    checkNote: string;
    /** Its page also opens at its own short address, when it is live. */
    ownAddress: boolean;
  };
}

interface Row {
  role: Role;
  is_pharmacist: boolean;
  display_name: string;
  pharmacies: PageRow & {
    id: string;
    slug: string;
    check_note: string;
    own_address: boolean;
    plans: PlanRow;
    store_profiles: { store_name: string };
  };
}

/** Who is signed in, checked by signature. Null for a visitor. */
export const getUser = cache(async () => {
  if (!supabaseConfig) return null;
  const { data } = await (await serverClient()).auth.getClaims();
  return data?.claims.email ? { id: data.claims.sub, email: data.claims.email } : null;
});

export async function requireUser(next: string) {
  return (await getUser()) ?? redirect(`/signin?next=${encodeURIComponent(next)}`);
}

/** The pharmacies this person works at. Read afresh on every page, so removing someone takes effect at once. */
export const getMemberships = cache(async (): Promise<Membership[]> => {
  const user = await getUser();
  if (!user) return [];
  const { data, error } = await (await serverClient())
    .from('members')
    .select('role, is_pharmacist, display_name, pharmacies!inner(id, slug, published_at, suspended_at, checked_at, sent_at, check_note, own_address, plans!inner(tier, paid_until), store_profiles!inner(store_name))')
    // Owners can also see their colleagues, and admins can see everyone.
    .eq('user_id', user.id)
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw new Error(`Could not read your pharmacies: ${error.message}`);

  return data
    .map(({ role, is_pharmacist, display_name, pharmacies: p }): Membership => ({
      role,
      isPharmacist: is_pharmacist,
      name: display_name,
      pharmacy: {
        id: p.id,
        slug: p.slug,
        storeName: p.store_profiles.store_name,
        tier: p.plans.tier,
        paidUntil: paidUntil(p.plans),
        lapsed: hasEnded(p.plans),
        status: pageState(p, p.plans),
        checked: p.checked_at !== null,
        rechecking: p.checked_at !== null && p.sent_at !== null,
        checkNote: p.check_note,
        ownAddress: p.own_address && coversOwnAddress(p.plans),
      },
    }))
    .sort((a, b) => a.pharmacy.storeName.localeCompare(b.pharmacy.storeName));
});

/** Names of the pharmacies that invited this person and are still waiting for them. */
export async function getInvitedTo(): Promise<string[]> {
  const { data, error } = await (await serverClient()).rpc('my_invitations');
  if (error) throw new Error(`Could not read your invitations: ${error.message}`);
  return (data as { store_name: string }[]).map((i) => i.store_name);
}

/** Null when there is no such pharmacy or this person doesn't work there. The two look the same on purpose. */
export const getMembership = async (slug: string) => (await getMemberships()).find((m) => m.pharmacy.slug === slug) ?? null;

export async function isPlatformAdmin() {
  const user = await getUser();
  if (!user) return false;
  const { data } = await (await serverClient()).from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return data !== null;
}

export interface Person {
  id: string;
  name: string;
  role: Role;
  isPharmacist: boolean;
}

export interface Invitation {
  id: string;
  email: string;
  role: Role;
  /** Last day in India it can be used. */
  until: string;
  expired: boolean;
}

/** Everyone with access, and for an owner or admin the invitations still open. The database returns none to staff. */
export async function getPeople(pharmacyId: string): Promise<{ people: Person[]; invitations: Invitation[] }> {
  const db = await serverClient();
  const [members, invitations] = await Promise.all([
    db.from('members').select('user_id, display_name, role, is_pharmacist').eq('pharmacy_id', pharmacyId).order('created_at'),
    db.from('invitations').select('id, email, role, expires_at').eq('pharmacy_id', pharmacyId).is('accepted_at', null).order('created_at'),
  ]);
  const error = members.error ?? invitations.error;
  if (error) throw new Error(`Could not read who has access: ${error.message}`);
  return {
    people: (members.data ?? []).map((m) => ({ id: m.user_id, name: m.display_name, role: m.role, isPharmacist: m.is_pharmacist })),
    invitations: (invitations.data ?? []).map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      until: toIndianDate(i.expires_at),
      expired: new Date(i.expires_at) <= new Date(),
    })),
  };
}

/** Why the platform took the page down, in the words saved with it. */
export async function getTakeDownReason(pharmacyId: string): Promise<string> {
  const { data, error } = await (await serverClient())
    .from('activity_log')
    .select('summary')
    .eq('pharmacy_id', pharmacyId)
    .eq('action', 'SUSPENDED')
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not read why the page is down: ${error.message}`);
  return data?.summary ?? 'Page taken down by the platform.';
}
