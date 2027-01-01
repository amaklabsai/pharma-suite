import { getStockFreshness, isDoorstepEligible, isExpired } from './compliance';
import { indianDate } from './plan-dates';
import type { Tone } from '@/components/ui';
import type { ComplianceIssue, InquiryRecord, MedicineCategory, MedicineItem, RxOrderRecord, ScheduleClass, StockStatus } from './types';

/** Plain-language wording for everything the rules layer knows. Screens never print raw codes. */

export const CATEGORY_LABEL: Record<MedicineCategory, string> = {
  Prescription: 'Prescription',
  OTC: 'No prescription',
  'Medical Device': 'Devices',
  Supplement: 'Supplements',
  Ayush: 'Ayush',
};

export const SCHEDULE_LABEL: Record<ScheduleClass, string> = {
  OTC: 'No prescription needed',
  H: 'Schedule H: prescription needed',
  H1: 'Schedule H1: prescription, counter only',
  X: 'Schedule X: prescription, counter only',
  NDPS: 'Controlled (NDPS): counter only',
  E1: 'Ayush Schedule E(1): prescription needed',
};

export const STOCK_LABEL: Record<StockStatus, { text: string; tone: Tone }> = {
  in_stock: { text: 'In stock', tone: 'ok' },
  low_stock: { text: 'Low stock', tone: 'warn' },
  out_of_stock: { text: 'Out of stock', tone: 'plain' },
};

export const ORDER_LABEL: Record<RxOrderRecord['verificationStatus'], { text: string; tone: Tone }> = {
  pending: { text: 'Waiting', tone: 'warn' },
  approved: { text: 'Approved', tone: 'ok' },
  rejected: { text: 'Rejected', tone: 'bad' },
};

export const INQUIRY_LABEL: Record<InquiryRecord['status'], { text: string; tone: Tone }> = {
  new: { text: 'New', tone: 'blue' },
  contacted: { text: 'Contacted', tone: 'warn' },
  resolved: { text: 'Resolved', tone: 'ok' },
  withdrawn: { text: 'Consent withdrawn', tone: 'plain' },
};

export const needsPrescription = (schedule: ScheduleClass) => schedule !== 'OTC';

export const isCounterOnly = (m: MedicineItem) =>
  m.scheduleClass === 'H1' || m.scheduleClass === 'X' || m.scheduleClass === 'NDPS' || m.isPregabalin || m.isAlcoholGt12PctGt30ml;

/** Why a medicine can't be delivered, in words a customer can act on. Null when it can. */
export function deliveryBlock(m: MedicineItem): string | null {
  if (isDoorstepEligible(m).eligible) {
    if (!(m.sellingPrice > 0)) return 'Ask us for the price first.';
    // The cost of sending it back must be shown before an order.
    return m.returnShippingCost === null ? 'We can’t take online orders for this one yet.' : null;
  }
  if (m.isBannedFdc) return 'This combination is banned in India and cannot be sold.';
  if (isExpired(m)) return 'This stock is past its best-before date.';
  if (isCounterOnly(m)) return 'The law allows this only at the counter. Bring your prescription to the pharmacy.';
  return 'Out of stock right now.';
}

export function freshnessText(iso: string): { status: 'fresh' | 'due_soon' | 'overdue'; daysAgo: number; updated: string; next: string } {
  if (!iso) return { status: 'overdue', daysAgo: 7, updated: 'Not confirmed yet', next: 'Nobody has checked it against the shelf' };
  const f = getStockFreshness(iso);
  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
  return {
    status: f.status,
    daysAgo: f.daysAgo,
    updated: f.daysAgo === 0 ? 'Updated today' : `Updated ${days(f.daysAgo)} ago`,
    next:
      f.daysUntilStale > 0
        ? `Next update due in ${days(f.daysUntilStale)}`
        : f.daysUntilStale === 0
          ? 'Next update due today'
          : `Next update is ${days(-f.daysUntilStale)} late`,
  };
}

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const telHref = (phone: string) => `tel:${phone.split(/[/(]/)[0].replace(/[^+\d]/g, '')}`;

/** Ends a sentence like "You can also …" whether or not there is a phone number. */
export const callOrVisit = (phone: string) => (phone ? `call ${phone}` : 'ask at the counter');

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v: string) => /^[+\d\s-]{8,16}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 10;

/** Upcoming dates from COMPLIANCE.md section 6, shown to staff until they pass. */
const RULE_CHANGES = [
  { date: '2027-01-01', text: 'New e-commerce rules start: 30-day low price, best-before date and return cost must be shown' },
  { date: '2027-01-09', text: 'Oral liquids over 12% alcohol in packs above 30 ml become Schedule H1, so counter only (expected date)' },
  { date: '2027-05-13', text: 'The main duties of the data protection law (DPDP) start' },
  { date: '2027-07-01', text: 'Packaged goods must be searchable by country of origin' },
];

export const rulesAhead = () => RULE_CHANGES.filter((r) => r.date >= indianDate());

export const todayInWords = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

/** A rule check in words the store can act on. */
export function issueText(issue: ComplianceIssue): string {
  switch (issue.category) {
    case 'DMR_1954':
      if (issue.message.includes('Scheduled disease')) return 'The wording names a disease that medicine adverts may not mention. Remove it.';
      if (issue.message.includes('Cure claim')) return 'The wording promises a cure. The law bans that.';
      return 'The wording makes a claim the law bans, such as “100% safe” or fast weight loss. Remove it.';
    case 'DISCOUNT':
      return 'Vague discount wording is not allowed. Show the MRP and price instead.';
    case 'BANNED_FDC':
      return 'This combination is banned in India. It stays hidden from customers.';
    case 'LMPC':
      return 'Add the net quantity. It must be shown next to the price.';
    case 'GSR_220E':
      return 'Counter only. Customers can’t order it for delivery.';
    default:
      if (issue.message.startsWith('PTR')) return 'The PTR is above the MRP.';
      return issue.message.includes('MRP') ? 'The selling price is above the MRP.' : 'The selling price is above the government ceiling price.';
  }
}
