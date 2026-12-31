import type { PackageTier } from './types';

export interface Plan {
  tier: PackageTier;
  /** Rupees for one licensed premises. */
  month: number;
  year: number;
  who: string;
  /** Only what a published pharmacy can use today. */
  adds: string[];
}

export const PLANS: Plan[] = [
  {
    tier: 'starter',
    month: 399,
    year: 3999,
    who: 'For a store that needs its licence, pharmacist and stock online.',
    adds: [
      'Drug licence, licence holder, address and registered pharmacist',
      'A medicine list customers can search, with prices and the date you last checked it',
      'Stock from a CSV file, checked for mistakes before it is saved',
      'A separate sign-in for each person on your staff',
    ],
  },
  {
    tier: 'growth',
    month: 999,
    year: 9999,
    who: 'For a store whose customers call to ask what is available.',
    adds: [
      'Customers ask about a medicine or complain from your page',
      'One list for your staff, showing what still needs an answer',
      'A privacy notice in Hindi and English, and consent customers can take back',
    ],
  },
  {
    tier: 'pro',
    month: 2499,
    year: 24999,
    who: 'For a store that delivers medicines in its own district.',
    adds: [
      'Delivery orders with the prescription attached',
      'Only your registered pharmacist can approve an order',
      'Medicines that must be sold at the counter can’t be ordered',
      'A numbered cash memo with GST for each approved order',
    ],
  },
];

export const EXTRA_PREMISES_DISCOUNT = 30;
export const SETUP_FEE = 1499;
