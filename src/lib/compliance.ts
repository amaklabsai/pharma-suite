import type { ComplianceIssue, MedicineItem, PackageTier } from './types';

export const TIER_ORDER: Record<PackageTier, number> = {
  starter: 0,
  growth: 1,
  pro: 2,
};

export function hasTier(active: PackageTier, required: PackageTier): boolean {
  return TIER_ORDER[active] >= TIER_ORDER[required];
}

export const TIER_LABELS: Record<PackageTier, { name: string; tagline: string }> = {
  starter: {
    name: 'Starter',
    tagline: 'Public licence and stock pages',
  },
  growth: {
    name: 'Growth',
    tagline: 'Adds customer questions',
  },
  pro: {
    name: 'Pro',
    tagline: 'Adds home delivery and prescriptions',
  },
};

export const STATUTORY_HELPLINES = {
  pvpiPhone: '1800-180-3024',
  pvpiLabel: 'PvPI Adverse Drug Reaction (ADR) Toll-Free Helpline',
  pvpiRef: 'CDSCO Circular PSUR-13011(14)/3/2025-eoffice (20 Nov 2025)',
  manasPhone: '1933',
  manasLabel: 'MANAS National Narcotics Helpline',
  manasRef: 'CDSCO Advisory IC-19013/9/2026-eoffice (14 Dec 2026)',
  nchPhone: '1915',
  nchLabel: 'National Consumer Helpline (NCH)',
  upCircularRef: 'FSDA/OC/2026-27/3208 (eff. 1 Nov 2026)',
};

// DMR Act 1954 ss. 3–5 & Drugs Rules Sch. J prohibited claim patterns (sample curated set)
const DMR_PATTERNS: { regex: RegExp; label: string }[] = [
  { regex: /\b(cures?|permanent cure|guaranteed cure)\b/i, label: 'Cure claim' },
  { regex: /\b(diabetes|cancer|blood pressure|hypertension|asthma|aids|hiv|epilepsy|tuberculosis|obesity|impotence|sexual stamina|sexual pleasure|menstrual disorder|miscarriage)\b/i, label: 'Scheduled disease reference (DMR 1954)' },
  { regex: /\b(100%\s*safe|no side effects?|zero side effects?|ayush[- ]approved|magic remedy|miracle drug)\b/i, label: 'Misleading/prohibited efficacy claim' },
  { regex: /\b(rapid weight loss|slim fast|glp-1 weight loss promo)\b/i, label: 'Surrogate/weight-loss promotional claim' },
];

// Vague/exaggerated discount claims flagged under CPA 2019, Kerala HC 2026:KER:44187, TN Advisory 13668/E4/2026
const VAGUE_DISCOUNT_PATTERNS: RegExp[] = [
  /\bup\s*to\s*(4\d|5\d|6\d|7\d|8\d|9\d)\s*%\s*(off|discount)\b/i,
  /\bflat\s*(5\d|6\d|7\d|8\d|9\d)\s*%\s*(off|discount)\b/i,
  /\bmega\s*sale\b/i,
  /\bclearance\s*loot\b/i,
  /\bhuge\s*discount\b/i,
  /\bbumper\s*offer\b/i,
];

// Curated patterns for banned s. 26A FDCs (incl. Jun 2026 notifications / well-known prohibited FDCs)
const BANNED_FDC_PATTERNS: RegExp[] = [
  /nimesulide\s*\+\s*paracetamol\s*\+\s*caffeine/i,
  /aceclofenac\s*\+\s*paracetamol\s*\+\s*rabeprazole/i,
  /chlorpheniramine\s*\+\s*phenylephrine\s*\+\s*caffeine\s*\+\s*paracetamol/i,
  /mefenamic\s*acid\s*\+\s*drotaverine\s*\+\s*paracetamol/i,
  /codeine\s*\+\s*chlorpheniramine/i,
  /pholcodine/i,
  /oxetacaine\s*\+\s*magaldrate\s*\+\s*simethicone\s*banned/i,
  /fixed\s*dose\s*banned/i,
];

// The same combinations as salts, for names written in another order or with strengths between them.
const BANNED_SALTS: RegExp[][] = [
  [/\bnimesulide\b/i, /\b(paracetamol|acetaminophen)\b/i, /\bcaffeine\b/i],
  [/\baceclofenac\b/i, /\b(paracetamol|acetaminophen)\b/i, /\brabeprazole\b/i],
  [/\bchlorpheniramine\b/i, /\bphenylephrine\b/i, /\bcaffeine\b/i, /\b(paracetamol|acetaminophen)\b/i],
  [/\bmefenamic acid\b/i, /\bdrotaverine\b/i, /\b(paracetamol|acetaminophen)\b/i],
  [/\bcodeine\b/i, /\bchlorpheniramine\b/i],
];

const PREGABALIN_PATTERN = /\bpregabalin\b/i;

// "Blood pressure monitor" names a product; it does not claim to treat anything.
const DEVICE_NAMES = /\bblood pressure\s+(monitor|machine|meter|cuff)s?\b/gi;

export function validateComplianceText(input: string): ComplianceIssue[] {
  const text = input.replace(DEVICE_NAMES, '');
  const issues: ComplianceIssue[] = [];
  if (!text.trim()) return issues;

  for (const p of DMR_PATTERNS) {
    if (p.regex.test(text)) {
      issues.push({
        severity: 'error',
        ruleRef: 'DMR Act 1954 ss. 3–5 / Sch. J',
        category: 'DMR_1954',
        message: `Blocked wording detected (${p.label}). Remove disease-cure, sexual vitality, or "100% safe" claims from public listings.`,
      });
    }
  }

  for (const rx of VAGUE_DISCOUNT_PATTERNS) {
    if (rx.test(text)) {
      issues.push({
        severity: 'error',
        ruleRef: 'CPA 2019 / Kerala HC 2026:KER:44187 / TN Adv. 13668/E4/2026',
        category: 'DISCOUNT',
        message: 'Vague or exaggerated discount banner detected (e.g., "Up to 50–80% off"). Show exact MRP and 30-day prior price instead.',
      });
    }
  }

  for (const rx of BANNED_FDC_PATTERNS) {
    if (rx.test(text)) {
      issues.push({
        severity: 'error',
        ruleRef: 'Drugs & Cosmetics Act s. 26A',
        category: 'BANNED_FDC',
        message: 'Combination matches a prohibited Fixed-Dose Combination (FDC) pattern under s. 26A. Must not be listed for sale.',
      });
    }
  }

  return issues;
}

/** Rule 65(17): stock past its date can be neither listed nor delivered. */
export function isExpired(item: MedicineItem, now = new Date()): boolean {
  if (!item.bestBeforeDate) return false;
  const end = new Date(`${item.bestBeforeDate}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end < now;
}

/** A hospital pharmacy's list shows the company, PTR and the selling price, so each should be there. getStockProblems counts the same. */
export const lacksHospitalPrice = (m: MedicineItem) => isPublicItem(m) && (!(m.ptr > 0) || !(m.sellingPrice > 0) || !m.manufacturer.trim());

/** Banned combinations and expired stock never reach the public list. */
export function isPublicItem(item: MedicineItem): boolean {
  return !item.isBannedFdc && !isExpired(item);
}

export function isDoorstepEligible(item: MedicineItem): { eligible: boolean; reason: string | null } {
  if (item.isBannedFdc) {
    return {
      eligible: false,
      reason: 'Blocked: Prohibited Fixed-Dose Combination (s. 26A, Drugs & Cosmetics Act). Cannot be stocked or sold.',
    };
  }
  if (item.scheduleClass === 'NDPS') {
    return {
      eligible: false,
      reason: 'Blocked under G.S.R. 220(E): NDPS controlled substances are strictly excluded from doorstep/online delivery.',
    };
  }
  if (item.scheduleClass === 'X') {
    return {
      eligible: false,
      reason: 'Blocked under G.S.R. 220(E) & Rule 65(9): Schedule X drugs require duplicate Rx and physical counter dispensing under lock & key.',
    };
  }
  if (item.scheduleClass === 'H1') {
    if (item.isPregabalin || PREGABALIN_PATTERN.test(item.genericName)) {
      return {
        eligible: false,
        reason: 'Blocked under G.S.R. 220(E) & G.S.R. 377(E) (eff. 16 Nov 2026): Pregabalin is Schedule H1 (Entry 51) — counter-only dispensing with 3-year H1 register.',
      };
    }
    if (item.isAlcoholGt12PctGt30ml) {
      return {
        eligible: false,
        reason: 'Blocked under G.S.R. 220(E) & G.S.R. 607(E) (eff. ~9 Jan 2027): Oral liquids >12% v/v alcohol in >30 ml packs move to Schedule H1 (Entry 52).',
      };
    }
    return {
      eligible: false,
      reason: 'Blocked under G.S.R. 220(E): Schedule H1 formulations are excluded from doorstep delivery and require in-person verification + 3-year register.',
    };
  }
  if (item.isPregabalin || PREGABALIN_PATTERN.test(item.genericName)) {
    return {
      eligible: false,
      reason: 'Blocked under G.S.R. 377(E) (eff. 16 Nov 2026): Pregabalin is classified as Schedule H1 (Entry 51) and excluded from online/doorstep orders.',
    };
  }
  if (item.isAlcoholGt12PctGt30ml) {
    return {
      eligible: false,
      reason: 'Blocked under G.S.R. 607(E) (eff. ~9 Jan 2027): Oral liquids >12% v/v alcohol (>30 ml) are transitioning to Schedule H1 — flagged counter-only.',
    };
  }
  if (isExpired(item)) {
    return {
      eligible: false,
      reason: 'Blocked under Rule 65(17): stock is past its best-before date.',
    };
  }
  if (item.stockStatus === 'out_of_stock') {
    return {
      eligible: false,
      reason: 'Currently out of stock. Check back after the next weekly stock refresh.',
    };
  }
  return { eligible: true, reason: null };
}

export function validateMedicineItem(item: MedicineItem): ComplianceIssue[] {
  const combined = `${item.brandName} ${item.genericName} ${item.description} ${item.warningNote}`;
  const issues = validateComplianceText(combined);

  if (!issues.some((i) => i.category === 'BANNED_FDC') && BANNED_SALTS.some((salts) => salts.every((salt) => salt.test(item.genericName)))) {
    issues.push({
      severity: 'error',
      ruleRef: 'Drugs & Cosmetics Act s. 26A',
      category: 'BANNED_FDC',
      message: 'Combination matches a prohibited Fixed-Dose Combination (FDC) pattern under s. 26A. Must not be listed for sale.',
    });
  }

  if (item.isBannedFdc && !issues.some((i) => i.category === 'BANNED_FDC')) {
    issues.push({
      severity: 'error',
      ruleRef: 'Drugs & Cosmetics Act s. 26A',
      category: 'BANNED_FDC',
      message: 'Marked as banned FDC (s. 26A). Remove from public orderable catalog immediately.',
    });
  }

  if (item.sellingPrice > item.mrp) {
    issues.push({
      severity: 'error',
      ruleRef: 'DPCO 2013 Para 26 / LMPC s. 18(2)',
      category: 'E_COMM_2026',
      message: `Selling price (Rs ${item.sellingPrice.toFixed(2)}) exceeds printed MRP (Rs ${item.mrp.toFixed(2)}).`,
    });
  }

  if (item.ptr > item.mrp) {
    issues.push({
      severity: 'error',
      ruleRef: 'DPCO 2013 Para 26',
      category: 'E_COMM_2026',
      message: `PTR (Rs ${item.ptr.toFixed(2)}) exceeds printed MRP (Rs ${item.mrp.toFixed(2)}).`,
    });
  }

  if (item.dpcoCeilingPrice !== null && item.sellingPrice > item.dpcoCeilingPrice) {
    issues.push({
      severity: 'error',
      ruleRef: 'DPCO 2013 Para 26',
      category: 'E_COMM_2026',
      message: `Selling price exceeds DPCO ceiling price (Rs ${item.dpcoCeilingPrice.toFixed(2)}).`,
    });
  }

  if ((item.category === 'OTC' || item.category === 'Medical Device' || item.category === 'Supplement') && !(item.netQuantityLmpc ?? '').trim()) {
    issues.push({
      severity: 'warning',
      ruleRef: 'LMPC Rules 2011 Rule 6(10) / s. 18(2)',
      category: 'LMPC',
      message: 'Non-DPCO-exempt item requires net quantity declaration when displaying retail price online.',
    });
  }

  if (item.scheduleClass === 'H1' || item.scheduleClass === 'X' || item.scheduleClass === 'NDPS' || item.isPregabalin || item.isAlcoholGt12PctGt30ml) {
    issues.push({
      severity: 'info',
      ruleRef: 'G.S.R. 220(E)',
      category: 'GSR_220E',
      message: 'Counter-only restricted item. Automatically blocked from doorstep delivery orders.',
    });
  }

  return issues;
}

export function validateRxAgeDays(rxIssueDate: string, rxType: 'acute' | 'chronic'): {
  valid: boolean;
  ageDays: number;
  maxDays: number;
  message: string | null;
} {
  const maxDays = rxType === 'chronic' ? 30 : 7;
  if (!rxIssueDate) {
    return { valid: false, ageDays: 999, maxDays, message: 'Enter the date on the prescription.' };
  }
  const issued = new Date(`${rxIssueDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = today.getTime() - issued.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (Number.isNaN(ageDays)) {
    return { valid: false, ageDays: 999, maxDays, message: 'Enter a valid date.' };
  }
  if (ageDays < 0) {
    return { valid: false, ageDays, maxDays, message: 'This date is in the future. Check the date on the prescription.' };
  }
  if (ageDays > maxDays) {
    return {
      valid: false,
      ageDays,
      maxDays,
      message: `This prescription is ${ageDays} days old. For ${rxType === 'acute' ? 'a short illness' : 'a long-term condition'} we can accept it up to ${maxDays} days after it was written.`,
    };
  }
  return { valid: true, ageDays, maxDays, message: null };
}

export function getStockFreshness(isoDate: string): {
  daysAgo: number;
  daysUntilStale: number;
  status: 'fresh' | 'due_soon' | 'overdue';
  label: string;
} {
  const updated = new Date(isoDate);
  if (Number.isNaN(updated.getTime())) {
    return { daysAgo: 0, daysUntilStale: 0, status: 'overdue', label: 'Stock not refreshed yet' };
  }
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - updated.getTime());
  const daysAgo = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const daysUntilStale = 7 - daysAgo;

  if (daysAgo <= 4) {
    return {
      daysAgo,
      daysUntilStale,
      status: 'fresh',
      label: daysAgo === 0 ? 'Updated today' : `Updated ${daysAgo}d ago`,
    };
  }
  if (daysAgo <= 7) {
    return {
      daysAgo,
      daysUntilStale,
      status: 'due_soon',
      label: daysUntilStale === 0 ? 'Weekly refresh due today' : `Refresh due in ${daysUntilStale}d`,
    };
  }
  return {
    daysAgo,
    daysUntilStale,
    status: 'overdue',
    label: `Overdue by ${daysAgo - 7}d`,
  };
}

/** The self-audit counts only when every check is ticked and it was signed in the last year (Rule 4(15)). */
export function getAuditStatus(state: Record<string, boolean>, signedAt: string | null) {
  const total = DARK_PATTERNS_13.length;
  const done = DARK_PATTERNS_13.filter((d) => state[d.id]).length;
  const ageDays = signedAt ? (Date.now() - new Date(signedAt).getTime()) / 86400000 : Infinity;
  return { done, total, signedAt, expired: signedAt !== null && ageDays > 365, current: done === total && ageDays <= 365 };
}

export const DARK_PATTERNS_13 = [
  { id: 'dp-01', name: 'False Urgency', desc: 'No fabricated countdown timers, fake low-stock alerts, or artificial demand claims.' },
  { id: 'dp-02', name: 'Basket Sneaking', desc: 'No pre-added medicines, add-ons, donations, or protection plans in order summary.' },
  { id: 'dp-03', name: 'Confirm Shaming', desc: 'No guilt-tripping language when declining optional offers or withdrawing consent.' },
  { id: 'dp-04', name: 'Forced Action', desc: 'No mandatory unrelated sign-ups, app installs, or marketing opt-ins to view statutory info.' },
  { id: 'dp-05', name: 'Subscription Trap', desc: 'No auto-renewing refill traps or difficult cancellation flows.' },
  { id: 'dp-06', name: 'Interface Interference', desc: 'Equal visual clarity for Accept/Decline and Consent Withdrawal actions.' },
  { id: 'dp-07', name: 'Bait and Switch', desc: 'Accurate selling price, availability status, and no silent medicine substitution.' },
  { id: 'dp-08', name: 'Drip Pricing', desc: 'Return shipping cost, GST, and total payable disclosed upfront before submission.' },
  { id: 'dp-09', name: 'Disguised Advertisements', desc: 'No sponsored rankings disguised as organic medical listings or fake reviews.' },
  { id: 'dp-10', name: 'Nagging', desc: 'No repeated intrusive popups forcing cookie, notification, or marketing consent.' },
  { id: 'dp-11', name: 'Trick Wording', desc: 'Plain English/Hindi consent wording; unchecked explicit consent boxes only.' },
  { id: 'dp-12', name: 'SaaS Billing', desc: 'Not applicable / no recurring covert charges without explicit per-cycle consent.' },
  { id: 'dp-13', name: 'Rogue Malwares', desc: 'No deceptive download buttons, fake security warnings, or unconsented trackers.' },
] as const;

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCount(count: number): string {
  return new Intl.NumberFormat('en-IN').format(count);
}

const PLURAL_RULES = new Intl.PluralRules('en-IN');

/** "1 entry", "1,284 entries". Pass the plural when it is not just an added "s". */
export function countLabel(count: number, one: string, other = `${one}s`): string {
  return `${formatCount(count)} ${PLURAL_RULES.select(count) === 'one' ? one : other}`;
}

export function formatDateTimeIST(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(d) + ' IST';
}

export function formatDateIN(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}
