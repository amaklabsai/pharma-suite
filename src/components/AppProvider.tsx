'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuditLogEntry,
  InquiryRecord,
  MedicineItem,
  PackageTier,
  PharmacistProfile,
  Rule65Checklist,
  RxOrderRecord,
  StoreProfile,
} from '@/lib/types';
import {
  AppStateSnapshot,
  SAMPLE_SLUG,
  loadFixtureState,
  loadStore,
  makeAuditLog,
  newReference,
  resetSample,
  saveStore,
  startingSnapshot,
} from '@/lib/data/adapter';
import { DATA_MODE_EVENT, getDataMode } from '@/lib/data/data-mode';
import { APP_URL } from '@/lib/business';
import { hasTier } from '@/lib/compliance';
import { NO_CHECKS, type NewInquiry, type NewOrder, type Sent } from '@/lib/customer-records';
import { unpackStock, type PackedStock } from '@/lib/medicines';
import type { PublicPharmacy } from '@/lib/public-pharmacy';
import { NO_CONNECTION } from '@/lib/sign-in';
import { contactGaps, deliveryGaps, missingDetails, pharmacistActor, type Gap } from '@/lib/disclosures';

/** A published pharmacy from the database. Its stock follows after the rest of the page, or null if that failed. */
export type LivePharmacy = PublicPharmacy & { stock: Promise<PackedStock | null> };

interface AppContextValue {
  /** Running in the browser, with this pharmacy's own details. */
  hydrated: boolean;
  /** From the database, so visitors can only read it. The others are kept in this browser. */
  live: boolean;
  stock: 'loading' | 'ready' | 'failed';
  /** Changes when the whole dataset is swapped; key form state on it so drafts never go stale. */
  dataVersion: number;
  /** False when no pharmacy has this address. */
  found: boolean;
  isSample: boolean;
  /** Turns `/medicines` into this pharmacy's own address for it. */
  path: (href: string) => string;
  /** Public details still to be given. The page is a draft until this is empty. */
  missing: Gap[];
  /** Questions are open: the package includes them and a complaints contact is named. */
  answers: boolean;
  /** Delivery is open: the package includes it and everything a customer must see first is there. */
  delivers: boolean;
  /** The last change is on screen but the browser refused to keep it. */
  saveFailed: boolean;
  packageTier: PackageTier;
  storeProfile: StoreProfile;
  pharmacistProfile: PharmacistProfile;
  medicines: MedicineItem[];
  inquiries: InquiryRecord[];
  rxOrders: RxOrderRecord[];
  auditLogs: AuditLogEntry[];
  adminAuthenticated: boolean;
  adminActor: string;
  setPackageTier: (tier: PackageTier) => void;
  updateStoreProfile: (patch: Partial<StoreProfile>, summary?: string) => void;
  updatePharmacistProfile: (patch: Partial<PharmacistProfile>) => void;
  upsertMedicine: (item: MedicineItem) => void;
  deleteMedicine: (id: string) => void;
  bulkImportMedicines: (items: MedicineItem[], removed: MedicineItem[]) => void;
  confirmStock: (checkedBy: string) => void;
  submitInquiry: (inquiry: NewInquiry) => Promise<Sent<InquiryRecord>>;
  /** The value is false when no question has this reference. */
  withdrawInquiryConsent: (referenceCode: string) => Promise<Sent<boolean>>;
  updateInquiryStatus: (id: string, status: InquiryRecord['status']) => void;
  submitRxOrder: (order: NewOrder) => Promise<Sent<RxOrderRecord>>;
  reviewRxOrder: (
    orderId: string,
    decision: 'approved' | 'rejected',
    checklist: Rule65Checklist,
    rejectionReason?: string
  ) => void;
  updateDarkPatternAudit: (checks: Record<string, boolean>, markComplete?: boolean) => void;
  signIn: (name: string) => void;
  signOut: () => void;
  resetDemoData: () => void;
}

/** Loaded only when a form is sent, so reading the pages stays light. */
async function online<T>(send: (forms: typeof import('@/lib/customer-forms')) => Promise<Sent<T>>): Promise<Sent<T>> {
  try {
    return await send(await import('@/lib/customer-forms'));
  } catch {
    return { ok: false, message: NO_CONNECTION };
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ slug, own, live, children }: { slug: string; own: boolean; live: LivePharmacy | null; children: React.ReactNode }) {
  const isSample = slug === SAMPLE_SLUG;
  const [state, setState] = useState<AppStateSnapshot>(() => ({
    ...startingSnapshot(slug),
    ...(live && { packageTier: live.tier, storeProfile: live.store, pharmacistProfile: live.pharmacist }),
  }));
  const [found, setFound] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  const changed = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  const [stock, setStock] = useState<AppContextValue['stock']>('loading');
  const [dataVersion, setDataVersion] = useState(0);
  const [adminActor, setAdminActor] = useState('');

  useEffect(() => {
    if (live) {
      setHydrated(true);
      let current = true;
      const show = (packed: PackedStock | null) => {
        if (!current) return;
        if (packed) setState((prev) => ({ ...prev, medicines: unpackStock(packed) }));
        setStock(packed ? 'ready' : 'failed');
      };
      // It also fails when the connection drops part of the way through the page.
      live.stock.then(show, () => show(null));
      return () => {
        current = false;
      };
    }
    const load = async () => {
      // The usual path stays synchronous so the first paint is not delayed.
      const next = getDataMode() === 'demo' ? loadStore(slug) : ((await loadFixtureState(slug)) ?? loadStore(slug));
      changed.current = false;
      setFound(next !== null);
      if (next) setState(next);
      setDataVersion((v) => v + 1);
      setHydrated(true);
      setStock('ready');
    };
    void load();
    window.addEventListener(DATA_MODE_EVENT, load);
    return () => window.removeEventListener(DATA_MODE_EVENT, load);
  }, [slug, live]);

  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    setSaveFailed(!saveStore(slug, state));
  }, [slug, state]);

  const commit = useCallback((updater: (prev: AppStateSnapshot) => AppStateSnapshot) => {
    changed.current = true;
    setState(updater);
  }, []);

  const path = useCallback(
    (href: string) => {
      // The dashboard needs signing in, which works only on the main address.
      if (own) return href.startsWith('/dashboard') ? `${APP_URL}/site/${slug}${href}` : href;
      return `/site/${slug}${href === '/' ? '' : href.startsWith('/#') ? href.slice(1) : href}`;
    },
    [slug, own]
  );

  const setPackageTier = useCallback(
    (tier: PackageTier) => {
      commit((prev) => ({
        ...prev,
        packageTier: tier,
        auditLogs: [
          makeAuditLog(
            'Package preview',
            'TIER_CHANGED',
            'tier',
            tier,
            `Previewed the ${tier} package.`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const updateStoreProfile = useCallback(
    (patch: Partial<StoreProfile>, summary = 'Updated store & Drug Licence profile details.') => {
      commit((prev) => ({
        ...prev,
        storeProfile: { ...prev.storeProfile, ...patch },
        auditLogs: [
          makeAuditLog(adminActor, 'STORE_UPDATED', 'store', prev.storeProfile.id, summary),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
    },
    [commit, adminActor]
  );

  const updatePharmacistProfile = useCallback(
    (patch: Partial<PharmacistProfile>) => {
      commit((prev) => {
        const updated = { ...prev.pharmacistProfile, ...patch };
        return {
          ...prev,
          pharmacistProfile: updated,
          auditLogs: [
            makeAuditLog(
              adminActor,
              'PHARMACIST_UPDATED',
              'pharmacist',
              updated.registrationNumber,
              `Updated the pharmacist details${updated.fullName ? ` for ${updated.fullName}` : ''}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [commit, adminActor]
  );

  const upsertMedicine = useCallback(
    (item: MedicineItem) => {
      const stamped = { ...item, updatedAt: new Date().toISOString() };
      commit((prev) => {
        const exists = prev.medicines.some((m) => m.id === item.id);
        const medicines = exists
          ? prev.medicines.map((m) => (m.id === item.id ? stamped : m))
          : [stamped, ...prev.medicines];
        return {
          ...prev,
          medicines,
          auditLogs: [
            makeAuditLog(
              adminActor,
              exists ? 'STOCK_UPDATED' : 'STOCK_ADDED',
              'stock',
              stamped.skuCode,
              `${exists ? 'Updated' : 'Added'} ${stamped.brandName} (${stamped.skuCode}).`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [commit, adminActor]
  );

  const deleteMedicine = useCallback(
    (id: string) => {
      commit((prev) => {
        const target = prev.medicines.find((m) => m.id === id);
        return {
          ...prev,
          medicines: prev.medicines.filter((m) => m.id !== id),
          auditLogs: [
            makeAuditLog(
              adminActor,
              'STOCK_DELETED',
              'stock',
              target?.skuCode ?? id,
              `Removed ${target?.brandName ?? id} from stock.`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [commit, adminActor]
  );

  const bulkImportMedicines = useCallback(
    (items: MedicineItem[], removed: MedicineItem[]) => {
      const codes = new Set([...items, ...removed].map((m) => m.skuCode));
      commit((prev) => ({
        ...prev,
        medicines: [...items, ...prev.medicines.filter((m) => !codes.has(m.skuCode))],
        auditLogs: [
          makeAuditLog(
            adminActor,
            'STOCK_CSV_IMPORT',
            'stock',
            `${items.length}_rows`,
            `Imported ${items.length} medicines from a CSV file${removed.length > 0 ? ` and removed ${removed.length}` : ''}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
    },
    [commit, adminActor]
  );

  // The only thing that moves the public date. Editing an item does not mean the whole list was checked.
  const confirmStock = useCallback(
    (checkedBy: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        storeProfile: { ...prev.storeProfile, stockLastUpdatedAt: now, stockConfirmedBy: checkedBy },
        auditLogs: [
          makeAuditLog(
            checkedBy,
            'STOCK_CONFIRMED',
            'stock',
            prev.storeProfile.id,
            `Checked the stock list against the shelf, ${prev.medicines.length} medicines.`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const submitInquiry = useCallback(
    async (payload: NewInquiry): Promise<Sent<InquiryRecord>> => {
      if (live) return online((forms) => forms.sendInquiry(slug, payload));
      const now = new Date().toISOString();
      const record: InquiryRecord = {
        ...payload,
        id: `inq-${Date.now()}`,
        referenceCode: newReference('INQ', state.inquiries.map((i) => i.referenceCode)),
        consentTimestamp: now,
        consentNoticeVersion: 'DPDP-2026-v1',
        status: 'new',
        createdAt: now,
      };
      commit((prev) => ({
        ...prev,
        inquiries: [record, ...prev.inquiries],
        auditLogs: [
          makeAuditLog(
            payload.patientName,
            'INQUIRY_SUBMITTED',
            'inquiry',
            record.referenceCode,
            `${payload.topic === 'complaint' ? 'Complaint' : 'Question'} received with ${payload.consentLanguage === 'hi' ? 'Hindi' : 'English'} consent.`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      return { ok: true, value: record };
    },
    [commit, live, slug, state.inquiries]
  );

  const withdrawInquiryConsent = useCallback(
    async (referenceCode: string): Promise<Sent<boolean>> => {
      const trimmed = referenceCode.trim().toUpperCase();
      if (live) return online((forms) => forms.withdrawInquiry(slug, trimmed));
      const matches = (inq: InquiryRecord) => inq.referenceCode.toUpperCase() === trimmed;
      if (!state.inquiries.some(matches)) return { ok: true, value: false };
      commit((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          matches(inq)
            ? { ...inq, status: 'withdrawn' as const, patientName: 'Removed', phone: '', email: '', medicineQuery: 'Removed', notes: '' }
            : inq
        ),
        auditLogs: [
          makeAuditLog(
            'Customer',
            'CONSENT_WITHDRAWN',
            'inquiry',
            trimmed,
            'Consent withdrawn. Their details were removed.'
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      return { ok: true, value: true };
    },
    [commit, live, slug, state.inquiries]
  );

  const updateInquiryStatus = useCallback(
    (id: string, status: InquiryRecord['status']) => {
      commit((prev) => {
        const target = prev.inquiries.find((i) => i.id === id);
        return {
          ...prev,
          inquiries: prev.inquiries.map((i) => (i.id === id ? { ...i, status } : i)),
          auditLogs: [
            makeAuditLog(
              adminActor,
              'INQUIRY_STATUS',
              'inquiry',
              target?.referenceCode ?? id,
              `Question marked ${status}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [commit, adminActor]
  );

  const submitRxOrder = useCallback(
    async (payload: NewOrder): Promise<Sent<RxOrderRecord>> => {
      if (live) return online((forms) => forms.sendOrder(slug, payload));
      const now = new Date();
      const retention = new Date(now);
      retention.setFullYear(retention.getFullYear() + 5);
      const record: RxOrderRecord = {
        ...payload,
        id: `ord-${Date.now()}`,
        orderCode: newReference('RX', state.rxOrders.map((o) => o.orderCode)),
        consentTimestamp: now.toISOString(),
        verificationStatus: 'pending',
        rule65Checklist: NO_CHECKS,
        verifiedByPharmacist: null,
        verifiedAt: null,
        rejectionReason: null,
        retentionUntil: retention.toISOString().slice(0, 10),
        createdAt: now.toISOString(),
      };
      commit((prev) => ({
        ...prev,
        rxOrders: [record, ...prev.rxOrders],
        auditLogs: [
          makeAuditLog(
            payload.patientName,
            'RX_ORDER_SUBMITTED',
            'rx_order',
            record.orderCode,
            'Home delivery order received. Waiting for the pharmacist.'
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      return { ok: true, value: record };
    },
    [commit, live, slug, state.rxOrders]
  );

  const reviewRxOrder = useCallback(
    (
      orderId: string,
      decision: 'approved' | 'rejected',
      checklist: Rule65Checklist,
      rejectionReason?: string
    ) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const target = prev.rxOrders.find((o) => o.id === orderId);
        const reviewer = decision === 'approved' ? pharmacistActor(prev.pharmacistProfile) : adminActor;
        // An approval must carry a registered pharmacist's name.
        if (!reviewer) return prev;
        return {
          ...prev,
          rxOrders: prev.rxOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  verificationStatus: decision,
                  rule65Checklist: checklist,
                  verifiedByPharmacist: reviewer,
                  verifiedAt: now,
                  rejectionReason: decision === 'rejected' ? rejectionReason || 'The prescription could not be verified.' : null,
                }
              : o
          ),
          auditLogs: [
            makeAuditLog(
              reviewer,
              decision === 'approved' ? 'RX_APPROVED' : 'RX_REJECTED',
              'rx_order',
              target?.orderCode ?? orderId,
              decision === 'approved'
                ? 'Order approved after checking the prescription.'
                : `Order rejected: ${rejectionReason || 'the prescription could not be verified.'}`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [commit, adminActor]
  );

  const updateDarkPatternAudit = useCallback(
    (checks: Record<string, boolean>, markComplete = false) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        storeProfile: {
          ...prev.storeProfile,
          darkPatternAuditState: checks,
          darkPatternAuditCompletedAt: markComplete ? now : prev.storeProfile.darkPatternAuditCompletedAt,
        },
        auditLogs: markComplete
          ? [
              makeAuditLog(
                adminActor,
                'DARK_PATTERN_AUDIT',
                'compliance',
                prev.storeProfile.id,
                'Signed the yearly audit.'
              ),
              ...prev.auditLogs,
            ].slice(0, 100)
          : prev.auditLogs,
      }));
    },
    [commit, adminActor]
  );

  const signIn = useCallback((name: string) => setAdminActor(name), []);
  const signOut = useCallback(() => setAdminActor(''), []);

  const resetDemoData = useCallback(() => {
    setState(resetSample());
    setDataVersion((v) => v + 1);
  }, []);

  const { storeProfile, pharmacistProfile, medicines, packageTier } = state;
  // The database doesn't publish a page with anything missing.
  const missing = useMemo(
    () => (live ? [] : missingDetails(storeProfile, pharmacistProfile, medicines.length)),
    [live, storeProfile, pharmacistProfile, medicines]
  );
  const reachable = contactGaps(storeProfile).length === 0;
  const answers = live ? live.open.questions : hasTier(packageTier, 'growth') && reachable;
  const delivers = live ? live.open.delivery : hasTier(packageTier, 'pro') && reachable && deliveryGaps(storeProfile, pharmacistProfile).length === 0;

  return (
    <AppContext.Provider
      value={{
        hydrated,
        live: live !== null,
        stock,
        dataVersion,
        found,
        isSample,
        path,
        missing,
        answers,
        delivers,
        saveFailed,
        packageTier,
        storeProfile,
        pharmacistProfile,
        medicines,
        inquiries: state.inquiries,
        rxOrders: state.rxOrders,
        auditLogs: state.auditLogs,
        adminAuthenticated: adminActor !== '',
        adminActor,
        setPackageTier,
        updateStoreProfile,
        updatePharmacistProfile,
        upsertMedicine,
        deleteMedicine,
        bulkImportMedicines,
        confirmStock,
        submitInquiry,
        withdrawInquiryConsent,
        updateInquiryStatus,
        submitRxOrder,
        reviewRxOrder,
        updateDarkPatternAudit,
        signIn,
        signOut,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
