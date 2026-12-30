'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  fillNulls,
  getDefaultSnapshot,
  loadFixtureState,
  loadLocalState,
  makeAuditLog,
  resetLocalState,
  saveLocalState,
} from '@/lib/data/adapter';
import { DATA_MODE_EVENT, getDataMode } from '@/lib/data/data-mode';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

interface AppContextValue {
  hydrated: boolean;
  /** Changes when the whole dataset is swapped; key form state on it so drafts never go stale. */
  dataVersion: number;
  mode: 'demo' | 'supabase';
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
  bulkImportMedicines: (items: MedicineItem[], replaceExisting: boolean) => void;
  refreshStockTimestamp: () => void;
  submitInquiry: (inquiry: Omit<InquiryRecord, 'id' | 'referenceCode' | 'consentTimestamp' | 'consentNoticeVersion' | 'status' | 'createdAt'>) => InquiryRecord;
  withdrawInquiryConsent: (referenceCode: string) => boolean;
  updateInquiryStatus: (id: string, status: InquiryRecord['status']) => void;
  submitRxOrder: (order: Omit<RxOrderRecord, 'id' | 'orderCode' | 'consentTimestamp' | 'verificationStatus' | 'rule65Checklist' | 'verifiedByPharmacist' | 'verifiedAt' | 'rejectionReason' | 'retentionUntil' | 'createdAt'>) => RxOrderRecord;
  reviewRxOrder: (
    orderId: string,
    decision: 'approved' | 'rejected',
    checklist: Rule65Checklist,
    rejectionReason?: string
  ) => void;
  updateDarkPatternAudit: (checks: Record<string, boolean>, markComplete?: boolean) => void;
  setAdminDemoSession: (authenticated: boolean, actorName?: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStateSnapshot>(() => getDefaultSnapshot());
  const [hydrated, setHydrated] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminActor, setAdminActor] = useState('Meenakshi Tripathi (UPSPC-R-048219)');

  useEffect(() => {
    const load = async () => {
      // The demo path stays synchronous so the first paint is not delayed.
      const next = getDataMode() === 'demo' ? loadLocalState() : ((await loadFixtureState()) ?? loadLocalState());
      setState(next);
      setDataVersion((v) => v + 1);
      setHydrated(true);
    };
    void load();
    window.addEventListener(DATA_MODE_EVENT, load);

    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      if (supabase) {
        supabase.auth.getSession().then(({ data }) => {
          if (data.session?.user?.email) {
            setAdminAuthenticated(true);
            setAdminActor(data.session.user.email);
          }
        });
        // Attempt background hydration from Supabase public statutory tables
        Promise.all([
          supabase.from('store_profile').select('*').limit(1).maybeSingle(),
          supabase.from('pharmacist_profile').select('*').limit(1).maybeSingle(),
          supabase.from('medicine_stock').select('*').order('brand_name'),
        ])
          .then(([storeRes, pharmRes, stockRes]) => {
            if (storeRes.data || pharmRes.data || (stockRes.data && stockRes.data.length > 0)) {
              setState((prev) => ({
                ...prev,
                storeProfile: storeRes.data
                  ? fillNulls({
                      ...prev.storeProfile,
                      id: storeRes.data.id,
                      storeName: storeRes.data.store_name,
                      licenceTitle: storeRes.data.licence_title,
                      entityType: storeRes.data.entity_type,
                      cinNumber: storeRes.data.cin_number ?? '',
                      gstin: storeRes.data.gstin ?? '',
                      fssaiNumber: storeRes.data.fssai_number ?? '',
                      form20Number: storeRes.data.form_20_number,
                      form21Number: storeRes.data.form_21_number,
                      licenceHolderName: storeRes.data.licence_holder_name,
                      licensingAuthority: storeRes.data.licensing_authority,
                      premisesAddress: storeRes.data.premises_address,
                      revenueDistrict: storeRes.data.revenue_district,
                      stateName: storeRes.data.state_name,
                      pincode: storeRes.data.pincode,
                      phone: storeRes.data.phone,
                      fax: storeRes.data.fax ?? '',
                      email: storeRes.data.email,
                      registeredRxEmail: storeRes.data.registered_rx_email,
                      operatingHours: storeRes.data.operating_hours,
                      hospitalPtrPtcMode: storeRes.data.hospital_ptr_ptc_mode,
                      stockLastUpdatedAt: storeRes.data.stock_last_updated_at,
                      siteUrl: storeRes.data.site_url ?? '',
                      grievanceOfficerName: storeRes.data.grievance_officer_name,
                      grievanceOfficerDesignation: storeRes.data.grievance_officer_designation,
                      grievanceOfficerEmail: storeRes.data.grievance_officer_email,
                      grievanceOfficerPhone: storeRes.data.grievance_officer_phone,
                      nchPartnerId: storeRes.data.nch_partner_id ?? '',
                      darkPatternAuditCompletedAt: storeRes.data.dark_pattern_audit_completed_at,
                      darkPatternAuditState: storeRes.data.dark_pattern_audit_state ?? {},
                      returnPolicy: storeRes.data.return_policy ?? prev.storeProfile.returnPolicy,
                    })
                  : prev.storeProfile,
                pharmacistProfile: pharmRes.data
                  ? fillNulls({
                      id: pharmRes.data.id,
                      fullName: pharmRes.data.full_name,
                      qualification: pharmRes.data.qualification,
                      councilName: pharmRes.data.council_name,
                      registrationNumber: pharmRes.data.registration_number,
                      registrationValidUpto: pharmRes.data.registration_valid_upto,
                      dutyHours: pharmRes.data.duty_hours,
                      photoUrl: pharmRes.data.photo_url,
                      isInCharge: pharmRes.data.is_in_charge,
                    })
                  : prev.pharmacistProfile,
              }));
            }
          })
          .catch(() => {
            // Silently retain local fallback if Supabase tables are not migrated yet
          });
      }
    }

    return () => window.removeEventListener(DATA_MODE_EVENT, load);
  }, []);

  const commit = useCallback((updater: (prev: AppStateSnapshot) => AppStateSnapshot) => {
    setState((prev) => {
      const next = updater(prev);
      saveLocalState(next);
      return next;
    });
  }, []);

  const setPackageTier = useCallback(
    (tier: PackageTier) => {
      commit((prev) => ({
        ...prev,
        packageTier: tier,
        auditLogs: [
          makeAuditLog(
            'Demo Switcher',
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
              `Updated the pharmacist details for ${updated.fullName}.`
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
          storeProfile: { ...prev.storeProfile, stockLastUpdatedAt: stamped.updatedAt },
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
          storeProfile: { ...prev.storeProfile, stockLastUpdatedAt: new Date().toISOString() },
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
    (items: MedicineItem[], replaceExisting: boolean) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        storeProfile: { ...prev.storeProfile, stockLastUpdatedAt: now },
        medicines: replaceExisting
          ? items
          : [
              ...items.map((i) => ({ ...i, id: prev.medicines.find((m) => m.skuCode === i.skuCode)?.id ?? i.id })),
              ...prev.medicines.filter((m) => !items.some((i) => i.skuCode === m.skuCode)),
            ],
        auditLogs: [
          makeAuditLog(
            adminActor,
            'STOCK_CSV_IMPORT',
            'stock',
            `${items.length}_rows`,
            `Imported ${items.length} medicines from a CSV file${replaceExisting ? ', replacing the old list' : ''}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
    },
    [commit, adminActor]
  );

  const refreshStockTimestamp = useCallback(() => {
    const now = new Date().toISOString();
    commit((prev) => ({
      ...prev,
      storeProfile: { ...prev.storeProfile, stockLastUpdatedAt: now },
      auditLogs: [
        makeAuditLog(
          adminActor,
          'STOCK_REFRESHED',
          'stock',
          prev.storeProfile.id,
          `Stock list checked, ${prev.medicines.length} medicines.`
        ),
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
  }, [commit, adminActor]);

  const submitInquiry = useCallback(
    (
      payload: Omit<
        InquiryRecord,
        'id' | 'referenceCode' | 'consentTimestamp' | 'consentNoticeVersion' | 'status' | 'createdAt'
      >
    ): InquiryRecord => {
      const now = new Date().toISOString();
      const record: InquiryRecord = {
        ...payload,
        id: `inq-${Date.now()}`,
        referenceCode: `KM-INQ-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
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
      return record;
    },
    [commit]
  );

  const withdrawInquiryConsent = useCallback(
    (referenceCode: string): boolean => {
      const trimmed = referenceCode.trim().toUpperCase();
      const matches = (inq: InquiryRecord) => inq.referenceCode.toUpperCase() === trimmed;
      if (!state.inquiries.some(matches)) return false;
      commit((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          matches(inq) ? { ...inq, status: 'withdrawn' as const } : inq
        ),
        auditLogs: [
          makeAuditLog(
            'Customer',
            'CONSENT_WITHDRAWN',
            'inquiry',
            trimmed,
            'Consent withdrawn. Do not contact this person.'
          ),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      return true;
    },
    [commit, state.inquiries]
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
    (
      payload: Omit<
        RxOrderRecord,
        | 'id'
        | 'orderCode'
        | 'consentTimestamp'
        | 'verificationStatus'
        | 'rule65Checklist'
        | 'verifiedByPharmacist'
        | 'verifiedAt'
        | 'rejectionReason'
        | 'retentionUntil'
        | 'createdAt'
      >
    ): RxOrderRecord => {
      const now = new Date();
      const retention = new Date(now);
      retention.setFullYear(retention.getFullYear() + 5);
      const record: RxOrderRecord = {
        ...payload,
        id: `ord-${Date.now()}`,
        orderCode: `KM-RX-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
        consentTimestamp: now.toISOString(),
        verificationStatus: 'pending',
        rule65Checklist: {
          prescriberIdentityVerified: false,
          patientIdentityVerified: false,
          rxDateWithinLimit: true,
          dosageAndQtyLegible: false,
          noSubstitutionLocked: true,
          notExcludedSchedule: true,
        },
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
      return record;
    },
    [commit]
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
        return {
          ...prev,
          rxOrders: prev.rxOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  verificationStatus: decision,
                  rule65Checklist: checklist,
                  verifiedByPharmacist: adminActor,
                  verifiedAt: now,
                  rejectionReason: decision === 'rejected' ? rejectionReason || 'The prescription could not be verified.' : null,
                }
              : o
          ),
          auditLogs: [
            makeAuditLog(
              adminActor,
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

  const setAdminDemoSession = useCallback((authenticated: boolean, actorName?: string) => {
    setAdminAuthenticated(authenticated);
    if (actorName) setAdminActor(actorName);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = resetLocalState();
    setState(fresh);
    setDataVersion((v) => v + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        hydrated,
        dataVersion,
        mode: state.mode,
        packageTier: state.packageTier,
        storeProfile: state.storeProfile,
        pharmacistProfile: state.pharmacistProfile,
        medicines: state.medicines,
        inquiries: state.inquiries,
        rxOrders: state.rxOrders,
        auditLogs: state.auditLogs,
        adminAuthenticated,
        adminActor,
        setPackageTier,
        updateStoreProfile,
        updatePharmacistProfile,
        upsertMedicine,
        deleteMedicine,
        bulkImportMedicines,
        refreshStockTimestamp,
        submitInquiry,
        withdrawInquiryConsent,
        updateInquiryStatus,
        submitRxOrder,
        reviewRxOrder,
        updateDarkPatternAudit,
        setAdminDemoSession,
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
