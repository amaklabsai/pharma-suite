import type { PackageTier } from './types';

export interface Plan {
  tier: PackageTier;
  who: string;
  /** Only what a published pharmacy can use today. */
  adds: string[];
}

export const PLANS: Plan[] = [
  {
    tier: 'starter',
    who: 'For a store that needs its licence, pharmacist and stock online.',
    adds: [
      'Drug licence, licence holder, address and registered pharmacist',
      'A medicine list customers can search, with prices and the date you last checked it',
      'Stock from your billing software’s CSV file, checked for mistakes before it is saved',
      'A record of every stock update and who checked it',
      'A counter sign in Hindi and English, with a QR code that opens your page',
      'A separate sign-in for each person on your staff',
    ],
  },
  {
    tier: 'growth',
    who: 'For a store whose customers call to ask what is available.',
    adds: [
      'Customers ask about a medicine or complain from your page',
      'One list for your staff, showing what still needs an answer',
      'A privacy notice in Hindi and English, and consent customers can take back',
    ],
  },
  {
    tier: 'pro',
    who: 'For a store that delivers medicines in its own district.',
    adds: [
      'Delivery orders with the prescription attached',
      'Only your registered pharmacist can approve an order',
      'Medicines that must be sold at the counter can’t be ordered',
      'A numbered cash memo with GST for each approved order',
      'The yearly check of your page that online sellers must do, with the date it was signed',
    ],
  },
];

/** What an admin sets at /admin/prices. Whole rupees for one licensed premises. Starter is free. */
export interface Prices {
  growthMonth: number;
  growthYear: number;
  proMonth: number;
  proYear: number;
  /** Percent off a paid plan for each store after the first. */
  extraStoreDiscount: number;
  /** Paid once. Zero is free. */
  setupFee: number;
}

/** What the database starts with. Shown only where there is no database. */
export const STARTING_PRICES: Prices = { growthMonth: 999, growthYear: 9999, proMonth: 2499, proYear: 24999, extraStoreDiscount: 30, setupFee: 1499 };

export const PRICE_COLUMNS = {
  growthMonth: 'growth_month',
  growthYear: 'growth_year',
  proMonth: 'pro_month',
  proYear: 'pro_year',
  extraStoreDiscount: 'extra_store_discount',
  setupFee: 'setup_fee',
} as const satisfies Record<keyof Prices, string>;

type Key = keyof Prices;
export type PriceRow = Record<(typeof PRICE_COLUMNS)[Key], number>;
const KEYS = Object.keys(PRICE_COLUMNS) as Key[];

export const toPrices = (row: PriceRow) => Object.fromEntries(KEYS.map((k) => [k, row[PRICE_COLUMNS[k]]])) as unknown as Prices;
export const toPriceRow = (prices: Prices) => Object.fromEntries(KEYS.map((k) => [PRICE_COLUMNS[k], prices[k]])) as PriceRow;

export const PRICE_LABEL: Record<Key, string> = {
  growthMonth: 'Growth, a month',
  growthYear: 'Growth, a year',
  proMonth: 'Pro, a month',
  proYear: 'Pro, a year',
  extraStoreDiscount: 'Discount for extra stores',
  setupFee: 'Set-up fee',
};

export const inRupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const inWords = (key: Key, n: number) => (key === 'extraStoreDiscount' ? `${n}%` : inRupees(n));

/** Each price that differs, as it was and as it is now. */
export const priceChanges = (before: Prices, after: Prices) =>
  KEYS.filter((key) => before[key] !== after[key]).map((key) => ({ key, label: PRICE_LABEL[key], from: inWords(key, before[key]), to: inWords(key, after[key]) }));

/** What stops these from being saved. The database has the same rules. */
export function priceProblems(p: Record<Key, number | null>): Partial<Record<Key, string>> {
  const wrong: Partial<Record<Key, string>> = {};
  const whole = (key: Key, least: number, most: number, say: string) => {
    const n = p[key];
    if (n === null || !Number.isInteger(n) || n < least || n > most) wrong[key] = say;
  };
  for (const key of ['growthMonth', 'proMonth'] as const) whole(key, 1, 1_000_000, 'Enter whole rupees, 1 or more.');
  for (const key of ['growthYear', 'proYear'] as const) whole(key, 1, 10_000_000, 'Enter whole rupees, 1 or more.');
  whole('extraStoreDiscount', 0, 90, 'Enter a whole number from 0 to 90.');
  whole('setupFee', 0, 1_000_000, 'Enter whole rupees, or 0 if it is free.');

  const fine = (...keys: Key[]) => keys.every((k) => !wrong[k]);
  for (const [month, year] of [
    ['growthMonth', 'growthYear'],
    ['proMonth', 'proYear'],
  ] as const)
    if (fine(month, year) && p[year]! > p[month]! * 12) wrong[year] = `This is more than 12 months, ${inRupees(p[month]! * 12)}.`;
  for (const [growth, pro] of [
    ['growthMonth', 'proMonth'],
    ['growthYear', 'proYear'],
  ] as const)
    if (fine(growth, pro) && p[pro]! < p[growth]!) wrong[pro] = 'Pro includes Growth, so it can’t cost less.';
  return wrong;
}
