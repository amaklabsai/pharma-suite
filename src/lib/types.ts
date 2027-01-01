export type PackageTier = 'starter' | 'growth' | 'pro';

export type LicenceTitle = 'Pharmacy' | 'Chemists and Druggists' | 'Drugstore';

export type EntityType = 'proprietorship' | 'partnership' | 'llp' | 'pvt_ltd' | 'ltd';

export type MedicineCategory = 'Prescription' | 'OTC' | 'Medical Device' | 'Supplement' | 'Ayush';

export type ScheduleClass = 'OTC' | 'H' | 'H1' | 'X' | 'NDPS' | 'E1';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface StoreProfile {
  id: string;
  storeName: string;
  // An empty string always means the owner has not given it yet.
  licenceTitle: LicenceTitle | '';
  entityType: EntityType | '';
  cinNumber: string;
  gstin: string;
  fssaiNumber: string;
  form20Number: string;
  form21Number: string;
  licenceHolderName: string;
  licensingAuthority: string;
  premisesAddress: string;
  revenueDistrict: string;
  stateName: string;
  pincode: string;
  phone: string;
  fax: string;
  email: string;
  registeredRxEmail: string;
  operatingHours: string;
  hospitalPtrPtcMode: boolean;
  /** When a named person last confirmed the list, not when an item was last edited. Empty until then. */
  stockLastUpdatedAt: string; // ISO
  stockConfirmedBy: string;
  siteUrl: string;
  grievanceOfficerName: string;
  grievanceOfficerDesignation: string;
  grievanceOfficerEmail: string;
  grievanceOfficerPhone: string;
  nchPartnerId: string;
  darkPatternAuditCompletedAt: string | null;
  darkPatternAuditState: Record<string, boolean>;
  /** Shown on /policies and before an order is placed (CP E-Commerce Rule 7(1)(a)). */
  returnPolicy: string;
}

export interface PharmacistProfile {
  id: string;
  fullName: string;
  qualification: string;
  councilName: string;
  registrationNumber: string;
  registrationValidUpto: string; // YYYY-MM-DD
  dutyHours: string;
  photoUrl: string | null;
  isInCharge: boolean;
}

export interface MedicineItem {
  id: string;
  skuCode: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  packSize: string;
  category: MedicineCategory;
  scheduleClass: ScheduleClass;
  isBannedFdc: boolean;
  isAlcoholGt12PctGt30ml: boolean;
  isPregabalin: boolean;
  stockStatus: StockStatus;
  quantityAvailable: number;
  mrp: number;
  priorPrice30d: number;
  /** What the customer pays. A hospital pharmacy's list calls it PTC. */
  sellingPrice: number;
  ptr: number; // Price to Retailer
  dpcoCeilingPrice: number | null;
  gstRate: number | null; // 5 or 0 (Nil life-saving). Null: not given
  hsnCode: string;
  netQuantityLmpc: string;
  unitSalePrice: string;
  countryOfOrigin: string;
  isImported: boolean;
  importerDetails: string;
  bestBeforeDate: string; // YYYY-MM-DD
  returnShippingCost: number | null; // Null: not given, so it can't be ordered online
  description: string;
  warningNote: string;
  updatedAt: string;
}

/** DPDP s. 9: a child's data needs a parent or guardian to consent. */
export type SubmittedFor = 'self' | 'guardian';

export interface InquiryRecord {
  id: string;
  topic?: 'availability' | 'complaint';
  submittedFor?: SubmittedFor;
  referenceCode: string;
  patientName: string;
  phone: string;
  email: string;
  medicineQuery: string;
  preferredContact: 'phone' | 'email';
  notes: string;
  consentLanguage: 'en' | 'hi';
  consentGiven: boolean;
  consentTimestamp: string;
  consentNoticeVersion: string;
  status: 'new' | 'contacted' | 'resolved' | 'withdrawn';
  createdAt: string;
}

export interface RxOrderItem {
  medicineId: string;
  skuCode: string;
  brandName: string;
  genericName: string;
  quantity: number;
  unitMrp: number;
  unitPrice: number;
  priorPrice30d: number;
  scheduleClass: ScheduleClass;
  countryOfOrigin: string;
  bestBeforeDate: string;
  netQuantityLmpc: string;
  /** As they were when it was ordered. Null when the owner had not given the rate. */
  gstRate?: number | null;
  hsnCode?: string;
}

export interface Rule65Checklist {
  prescriberIdentityVerified: boolean;
  patientIdentityVerified: boolean;
  rxDateWithinLimit: boolean;
  dosageAndQtyLegible: boolean;
  noSubstitutionLocked: boolean;
  notExcludedSchedule: boolean;
}

export interface RxOrderRecord {
  id: string;
  submittedFor?: SubmittedFor;
  orderCode: string;
  patientName: string;
  patientAddress: string;
  patientPhone: string;
  patientEmail: string;
  deliveryDistrict: string;
  rxType: 'acute' | 'chronic';
  rxIssueDate: string; // YYYY-MM-DD
  prescriberName: string;
  prescriberRegNo: string;
  rxFileName: string;
  /** Kept in the browser only. A published pharmacy's prescriptions are files at rxUploadPath. */
  rxFileDataUrl?: string;
  rxUploadPath?: string | null;
  items: RxOrderItem[];
  totalMrp: number;
  totalPayable: number;
  returnShippingCost: number;
  noSubstitutionAcknowledged: boolean;
  consentLanguage: 'en' | 'hi';
  consentGiven: boolean;
  consentTimestamp: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  rule65Checklist: Rule65Checklist;
  verifiedByPharmacist: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  retentionUntil: string; // YYYY-MM-DD (5 yrs)
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  entityType: 'store' | 'pharmacist' | 'stock' | 'inquiry' | 'rx_order' | 'compliance' | 'tier';
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface ComplianceIssue {
  severity: 'error' | 'warning' | 'info';
  ruleRef: string;
  category: 'DMR_1954' | 'DISCOUNT' | 'BANNED_FDC' | 'GSR_220E' | 'LMPC' | 'PPR_12_1' | 'E_COMM_2026';
  message: string;
}
