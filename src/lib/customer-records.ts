import type { InquiryRecord, RxOrderItem, RxOrderRecord } from './types';

/** What a customer fills in. The rest is added when it is saved. */
export type NewInquiry = Omit<InquiryRecord, 'id' | 'referenceCode' | 'consentTimestamp' | 'consentNoticeVersion' | 'status' | 'createdAt'>;
export type NewOrder = Omit<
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
  | 'rxUploadPath'
>;

/** The answer to sending a form: what was saved, or why not in words fit to show. */
export type Sent<T> = { ok: true; value: T } | { ok: false; message: string };

export const NO_CHECKS: RxOrderRecord['rule65Checklist'] = {
  prescriberIdentityVerified: false,
  patientIdentityVerified: false,
  rxDateWithinLimit: false,
  dosageAndQtyLegible: false,
  noSubstitutionLocked: false,
  notExcludedSchedule: false,
};

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows as the database returns them */
export type Row = Record<string, any>;

export const INQUIRY_SELECT =
  'id, reference_code, topic, submitted_for, patient_name, phone, email, medicine_query, preferred_contact, notes, consent_language, consent_given, consent_timestamp, consent_notice_version, status, created_at';

export const toInquiry = (r: Row): InquiryRecord => ({
  id: r.id,
  referenceCode: r.reference_code,
  topic: r.topic,
  submittedFor: r.submitted_for,
  patientName: r.patient_name,
  phone: r.phone,
  email: r.email,
  medicineQuery: r.medicine_query,
  preferredContact: r.preferred_contact,
  notes: r.notes,
  consentLanguage: r.consent_language,
  consentGiven: r.consent_given,
  consentTimestamp: r.consent_timestamp,
  consentNoticeVersion: r.consent_notice_version,
  status: r.status,
  createdAt: r.created_at,
});

export const ORDER_SELECT =
  'id, order_code, submitted_for, patient_name, patient_address, patient_phone, patient_email, delivery_district, rx_type, rx_issue_date, prescriber_name, prescriber_reg_no, rx_file_name, rx_upload_path, items, total_mrp, total_payable, return_shipping_cost, no_substitution_acknowledged, consent_language, consent_given, consent_timestamp, verification_status, rule_65_checklist, verified_by, verified_at, rejection_reason, retention_until, created_at';

export const toOrderItem = (i: Row): RxOrderItem => ({
  medicineId: i.medicine_id,
  skuCode: i.sku_code,
  brandName: i.brand_name,
  genericName: i.generic_name,
  quantity: i.quantity,
  unitMrp: i.unit_mrp,
  unitPrice: i.unit_price,
  priorPrice30d: i.prior_price_30d ?? 0,
  scheduleClass: i.schedule_class,
  countryOfOrigin: i.country_of_origin,
  bestBeforeDate: i.best_before_date ?? '',
  netQuantityLmpc: i.net_quantity_lmpc,
  gstRate: i.gst_rate ?? null,
  hsnCode: i.hsn_code ?? '',
});

export const toOrder = (r: Row): RxOrderRecord => ({
  id: r.id,
  orderCode: r.order_code,
  submittedFor: r.submitted_for,
  patientName: r.patient_name,
  patientAddress: r.patient_address,
  patientPhone: r.patient_phone,
  patientEmail: r.patient_email,
  deliveryDistrict: r.delivery_district,
  rxType: r.rx_type ?? 'acute',
  rxIssueDate: r.rx_issue_date ?? '',
  prescriberName: r.prescriber_name,
  prescriberRegNo: r.prescriber_reg_no,
  rxFileName: r.rx_file_name,
  rxUploadPath: r.rx_upload_path,
  items: r.items.map(toOrderItem),
  totalMrp: r.total_mrp,
  totalPayable: r.total_payable,
  returnShippingCost: r.return_shipping_cost,
  noSubstitutionAcknowledged: r.no_substitution_acknowledged,
  consentLanguage: r.consent_language,
  consentGiven: r.consent_given,
  consentTimestamp: r.consent_timestamp,
  verificationStatus: r.verification_status,
  rule65Checklist: { ...NO_CHECKS, ...r.rule_65_checklist },
  verifiedByPharmacist: r.verified_by,
  verifiedAt: r.verified_at,
  rejectionReason: r.rejection_reason,
  retentionUntil: r.retention_until,
  createdAt: r.created_at,
});
