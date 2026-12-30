import {
  AuditLogEntry,
  InquiryRecord,
  MedicineItem,
  PackageTier,
  PharmacistProfile,
  RxOrderRecord,
  StoreProfile,
} from '../types';
import { getDataMode } from './data-mode';
import { getEnvPackageTier, isSupabaseConfigured } from '../supabase/env';
import {
  SEED_AUDIT_LOGS,
  SEED_INQUIRIES,
  SEED_MEDICINES,
  SEED_PHARMACIST_PROFILE,
  SEED_RX_ORDERS,
  SEED_STORE_PROFILE,
} from './seed';

const STORAGE_KEY = 'kashi_medicos_pharmacy_demo_v3';

const NULLABLE_FIELDS = new Set([
  'photoUrl',
  'dpcoCeilingPrice',
  'darkPatternAuditCompletedAt',
  'rxFileDataUrl',
  'verifiedByPharmacist',
  'verifiedAt',
  'rejectionReason',
]);

/** Optional database columns arrive as null; the UI types promise strings. */
export function fillNulls<T extends object>(row: T): T {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      value === null && !NULLABLE_FIELDS.has(key) ? '' : value,
    ])
  ) as T;
}

function normaliseState(state: AppStateSnapshot): AppStateSnapshot {
  return {
    ...state,
    storeProfile: {
      ...fillNulls(state.storeProfile),
      darkPatternAuditState: state.storeProfile.darkPatternAuditState ?? {},
    },
    pharmacistProfile: fillNulls(state.pharmacistProfile),
    medicines: state.medicines.map(fillNulls),
    inquiries: state.inquiries.map(fillNulls),
    rxOrders: state.rxOrders.map((order) => ({ ...fillNulls(order), items: order.items ?? [] })),
    auditLogs: state.auditLogs.map(fillNulls),
  };
}

export interface AppStateSnapshot {
  mode: 'demo' | 'supabase';
  packageTier: PackageTier;
  storeProfile: StoreProfile;
  pharmacistProfile: PharmacistProfile;
  medicines: MedicineItem[];
  inquiries: InquiryRecord[];
  rxOrders: RxOrderRecord[];
  auditLogs: AuditLogEntry[];
}

export function getDefaultSnapshot(): AppStateSnapshot {
  return {
    mode: isSupabaseConfigured() ? 'supabase' : 'demo',
    packageTier: getEnvPackageTier(),
    storeProfile: SEED_STORE_PROFILE,
    pharmacistProfile: SEED_PHARMACIST_PROFILE,
    medicines: SEED_MEDICINES,
    inquiries: SEED_INQUIRIES,
    rxOrders: SEED_RX_ORDERS,
    auditLogs: SEED_AUDIT_LOGS,
  };
}

export function loadLocalState(): AppStateSnapshot {
  const defaults = getDefaultSnapshot();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppStateSnapshot>;
    return normaliseState({
      mode: defaults.mode,
      packageTier: parsed.packageTier ?? defaults.packageTier,
      storeProfile: parsed.storeProfile ? { ...defaults.storeProfile, ...parsed.storeProfile } : defaults.storeProfile,
      pharmacistProfile: parsed.pharmacistProfile
        ? { ...defaults.pharmacistProfile, ...parsed.pharmacistProfile }
        : defaults.pharmacistProfile,
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : defaults.medicines,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : defaults.inquiries,
      rxOrders: Array.isArray(parsed.rxOrders) ? parsed.rxOrders : defaults.rxOrders,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : defaults.auditLogs,
    });
  } catch {
    return defaults;
  }
}

/** Dev-only: swaps in a stress fixture when `?data=` is set. Always null in production. */
export async function loadFixtureState(): Promise<AppStateSnapshot | null> {
  if (process.env.NODE_ENV !== 'production') {
    const mode = getDataMode();
    if (mode !== 'demo') {
      const { buildFixture } = await import('./worst-case');
      return normaliseState({ ...loadLocalState(), ...buildFixture(mode) });
    }
  }
  return null;
}

export function saveLocalState(snapshot: AppStateSnapshot): void {
  // Edits made while a dev fixture is active must not overwrite the saved demo state.
  if (typeof window === 'undefined' || getDataMode() !== 'demo') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Handle storage quota gracefully in demo mode
  }
}

export function resetLocalState(): AppStateSnapshot {
  const fresh = getDefaultSnapshot();
  if (typeof window !== 'undefined' && getDataMode() === 'demo') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return fresh;
}

export function makeAuditLog(
  actor: string,
  action: string,
  entityType: AuditLogEntry['entityType'],
  entityId: string,
  summary: string
): AuditLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  };
}
