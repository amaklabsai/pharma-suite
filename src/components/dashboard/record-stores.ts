import type { InquiryRecord, MedicineItem, Rule65Checklist, RxOrderRecord } from '@/lib/types';

// Wherever the records are kept. A change resolves to a message when it could not be saved, or null when it was.

export interface QuestionStore {
  inquiries: InquiryRecord[];
  /** Said under the list when it isn't all there. */
  notice?: string;
  setStatus: (inquiry: InquiryRecord, status: InquiryRecord['status']) => Promise<string | null>;
}

/** Missing means it never arrived. Failed means we couldn't ask. */
export type PrescriptionFile = { url: string; image: boolean } | 'missing' | 'failed';

export interface OrderStore {
  orders: RxOrderRecord[];
  notice?: string;
  /** At least the ones in waiting orders, to check them again before they are approved. */
  medicines: MedicineItem[];
  district: string;
  rxEmail: string;
  /** The registered pharmacist who is here to approve, or why nobody is. */
  signer: { name: string } | { problem: string };
  /** An order can't be approved until its prescription is here. */
  needsFile: boolean;
  readFile: (order: RxOrderRecord) => Promise<PrescriptionFile>;
  review: (order: RxOrderRecord, decision: 'approved' | 'rejected', checks: Rule65Checklist, reason: string) => Promise<string | null>;
  memoHref: (order: RxOrderRecord) => string;
}

export const NO_PHARMACIST = 'Add the pharmacist’s name and registration number first. Only a registered pharmacist can approve an order.';
