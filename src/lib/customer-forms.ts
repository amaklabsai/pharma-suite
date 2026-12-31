import type { PostgrestError } from '@supabase/supabase-js';
import { NO_CHECKS, toOrderItem, type NewInquiry, type NewOrder, type Sent } from './customer-records';
import { databaseMessage } from './sign-in';
import { visitorClient } from './supabase/visitor';
import type { InquiryRecord, RxOrderRecord } from './types';

// Sent straight from the customer's browser, so the limits on sending count the customer and not our own server.

let client: ReturnType<typeof visitorClient> | null = null;
const db = () => (client ??= visitorClient());

const refusal = (error: PostgrestError): { ok: false; message: string } => ({
  ok: false,
  message: /violates|too long|invalid input/.test(error.message) ? 'Something you entered isn’t allowed. Check the form and send it again.' : databaseMessage(error),
});

export async function sendInquiry(slug: string, q: NewInquiry): Promise<Sent<InquiryRecord>> {
  const { data, error } = await db().rpc('submit_inquiry', {
    p_slug: slug,
    p_topic: q.topic ?? 'availability',
    p_submitted_for: q.submittedFor ?? 'self',
    p_name: q.patientName,
    p_phone: q.phone,
    p_email: q.email,
    p_query: q.medicineQuery,
    p_preferred_contact: q.preferredContact,
    p_notes: q.notes,
    p_consent_language: q.consentLanguage,
    p_consent: q.consentGiven,
  });
  if (error) return refusal(error);
  const { reference_code, created_at } = data as { reference_code: string; created_at: string };
  return {
    ok: true,
    value: { ...q, id: reference_code, referenceCode: reference_code, createdAt: created_at, consentTimestamp: created_at, consentNoticeVersion: '', status: 'new' },
  };
}

/** The value is false when no question has this reference. */
export async function withdrawInquiry(slug: string, reference: string): Promise<Sent<boolean>> {
  const { data, error } = await db().rpc('withdraw_inquiry', { p_slug: slug, p_reference: reference });
  return error ? refusal(error) : { ok: true, value: data as boolean };
}

/** Saves the order. A prescription still has to be uploaded to the path that comes back. */
export async function sendOrder(slug: string, o: NewOrder): Promise<Sent<RxOrderRecord>> {
  const { data, error } = await db().rpc('submit_order', {
    p_slug: slug,
    p_items: o.items.map((i) => ({ medicine_id: i.medicineId, quantity: i.quantity })),
    // Adding prices in the browser can leave a stray fraction of a paisa.
    p_expected_total: Math.round(o.totalPayable * 100) / 100,
    p_submitted_for: o.submittedFor ?? 'self',
    p_name: o.patientName,
    p_address: o.patientAddress,
    p_phone: o.patientPhone,
    p_email: o.patientEmail,
    p_district: o.deliveryDistrict,
    p_rx_type: o.rxType,
    p_rx_issue_date: o.rxIssueDate || null,
    p_prescriber_name: o.prescriberName,
    p_prescriber_reg_no: o.prescriberRegNo,
    p_rx_file_name: o.rxFileName.slice(-200),
    p_no_substitution: o.noSubstitutionAcknowledged,
    p_consent_language: o.consentLanguage,
    p_consent: o.consentGiven,
  });
  if (error) return refusal(error);
  return {
    ok: true,
    value: {
      ...o,
      id: data.order_code,
      orderCode: data.order_code,
      items: data.items.map(toOrderItem),
      totalMrp: data.total_mrp,
      totalPayable: data.total_payable,
      returnShippingCost: data.return_shipping_cost,
      rxUploadPath: data.rx_upload_path,
      consentTimestamp: data.created_at,
      createdAt: data.created_at,
      verificationStatus: 'pending',
      rule65Checklist: NO_CHECKS,
      verifiedByPharmacist: null,
      verifiedAt: null,
      rejectionReason: null,
      retentionUntil: '',
    },
  };
}

/** False when it didn't arrive. The database takes it for one hour after the order, once. */
export async function uploadPrescription(path: string, dataUrl: string): Promise<boolean> {
  const file = await (await fetch(dataUrl)).blob();
  const { error } = await db().storage.from('prescriptions').upload(path, file, { contentType: file.type });
  // An earlier try may have arrived although its answer was lost.
  return !error || /already exists/i.test(error.message);
}
