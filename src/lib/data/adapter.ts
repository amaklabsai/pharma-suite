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
import {
  SEED_AUDIT_LOGS,
  SEED_INQUIRIES,
  SEED_MEDICINES,
  SEED_PHARMACIST_PROFILE,
  SEED_RX_ORDERS,
  SEED_STORE_PROFILE,
} from './seed';

/** The one pharmacy with made-up details. Every page that shows it says so. */
export const SAMPLE_SLUG = 'kashi-medicos';

const KEY_PREFIX = 'up_pharmacy_v1:';

const NULLABLE_FIELDS = new Set([
  'photoUrl',
  'dpcoCeilingPrice',
  'gstRate',
  'returnShippingCost',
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

export interface AppStateSnapshot {
  packageTier: PackageTier;
  storeProfile: StoreProfile;
  pharmacistProfile: PharmacistProfile;
  medicines: MedicineItem[];
  inquiries: InquiryRecord[];
  rxOrders: RxOrderRecord[];
  auditLogs: AuditLogEntry[];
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

const sampleSnapshot = (): AppStateSnapshot => ({
  packageTier: 'pro',
  storeProfile: SEED_STORE_PROFILE,
  pharmacistProfile: SEED_PHARMACIST_PROFILE,
  medicines: SEED_MEDICINES,
  inquiries: SEED_INQUIRIES,
  rxOrders: SEED_RX_ORDERS,
  auditLogs: SEED_AUDIT_LOGS,
});

/** A new pharmacy starts empty. A made-up licence number or date must never reach a public page. */
const blankSnapshot = (slug: string, storeName = ''): AppStateSnapshot => ({
  packageTier: 'starter',
  storeProfile: {
    id: `store-${slug}`,
    storeName,
    licenceTitle: '',
    entityType: '',
    cinNumber: '',
    gstin: '',
    fssaiNumber: '',
    form20Number: '',
    form21Number: '',
    licenceHolderName: '',
    licensingAuthority: '',
    premisesAddress: '',
    revenueDistrict: '',
    // The product serves this one state, so these two are facts, not guesses.
    stateName: 'Uttar Pradesh',
    pincode: '',
    phone: '',
    fax: '',
    email: '',
    registeredRxEmail: '',
    operatingHours: '',
    hospitalPtrPtcMode: false,
    stockLastUpdatedAt: '',
    stockConfirmedBy: '',
    siteUrl: '',
    grievanceOfficerName: '',
    grievanceOfficerDesignation: '',
    grievanceOfficerEmail: '',
    grievanceOfficerPhone: '',
    nchPartnerId: '',
    darkPatternAuditCompletedAt: null,
    darkPatternAuditState: {},
    returnPolicy: '',
  },
  pharmacistProfile: {
    id: `pharmacist-${slug}`,
    fullName: '',
    qualification: '',
    councilName: 'Uttar Pradesh State Pharmacy Council',
    registrationNumber: '',
    registrationValidUpto: '',
    dutyHours: '',
    photoUrl: null,
    isInCharge: false,
  },
  medicines: [],
  inquiries: [],
  rxOrders: [],
  auditLogs: [],
});

/** What to draw before the browser's saved copy has been read. */
export const startingSnapshot = (slug: string) => (slug === SAMPLE_SLUG ? sampleSnapshot() : blankSnapshot(slug));

/** Null when no pharmacy has this address. */
export function loadStore(slug: string): AppStateSnapshot | null {
  const defaults = startingSnapshot(slug);
  const missing = slug === SAMPLE_SLUG ? defaults : null;
  if (typeof window === 'undefined') return missing;
  try {
    const raw = window.localStorage.getItem(KEY_PREFIX + slug);
    if (!raw) return missing;
    const saved = JSON.parse(raw) as Partial<AppStateSnapshot>;
    return normaliseState({
      packageTier: saved.packageTier ?? defaults.packageTier,
      storeProfile: { ...defaults.storeProfile, ...saved.storeProfile },
      pharmacistProfile: { ...defaults.pharmacistProfile, ...saved.pharmacistProfile },
      medicines: Array.isArray(saved.medicines) ? saved.medicines : defaults.medicines,
      inquiries: Array.isArray(saved.inquiries) ? saved.inquiries : defaults.inquiries,
      rxOrders: Array.isArray(saved.rxOrders) ? saved.rxOrders : defaults.rxOrders,
      auditLogs: Array.isArray(saved.auditLogs) ? saved.auditLogs : defaults.auditLogs,
    });
  } catch {
    return missing;
  }
}

/** Dev-only: swaps in a stress fixture when `?data=` is set. Always null in production. */
export async function loadFixtureState(slug: string): Promise<AppStateSnapshot | null> {
  if (process.env.NODE_ENV !== 'production') {
    const mode = getDataMode();
    if (mode !== 'demo') {
      const { buildFixture } = await import('./worst-case');
      return normaliseState({ ...(loadStore(slug) ?? startingSnapshot(slug)), ...buildFixture(mode) });
    }
  }
  return null;
}

/** False when the browser refused, for example because its storage is full. */
export function saveStore(slug: string, snapshot: AppStateSnapshot): boolean {
  // Edits made while a dev fixture is active must not overwrite the saved state.
  if (getDataMode() !== 'demo') return true;
  try {
    window.localStorage.setItem(KEY_PREFIX + slug, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function createStore(slug: string, storeName: string): 'created' | 'taken' | 'failed' {
  try {
    if (slug === SAMPLE_SLUG || window.localStorage.getItem(KEY_PREFIX + slug) !== null) return 'taken';
    window.localStorage.setItem(KEY_PREFIX + slug, JSON.stringify(blankSnapshot(slug, storeName)));
    return 'created';
  } catch {
    return 'failed';
  }
}

/** The pharmacies set up in this browser, by name. The sample is not one of them. */
export function listStores(): { slug: string; state: AppStateSnapshot }[] {
  try {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(KEY_PREFIX) && key !== KEY_PREFIX + SAMPLE_SLUG)
      .flatMap((key) => {
        const slug = key.slice(KEY_PREFIX.length);
        const state = loadStore(slug);
        return state ? [{ slug, state }] : [];
      })
      .sort((a, b) => a.state.storeProfile.storeName.localeCompare(b.state.storeProfile.storeName));
  } catch {
    return [];
  }
}

export function resetSample(): AppStateSnapshot {
  if (getDataMode() === 'demo') {
    try {
      window.localStorage.removeItem(KEY_PREFIX + SAMPLE_SLUG);
    } catch {
      // Nothing was saved, so there is nothing to clear.
    }
  }
  return sampleSnapshot();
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

/** A reference a customer can read out over the phone, never one already in use at this store. */
export function newReference(prefix: 'INQ' | 'RX', used: string[]): string {
  let code: string;
  do {
    code = `${prefix}-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`;
  } while (used.includes(code));
  return code;
}
