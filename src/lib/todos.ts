import type { SectionKey } from '@/components/dashboard/sections';
import { countLabel, formatDateIN, getAuditStatus, hasTier } from './compliance';
import type { PharmacistDetails, StoreDetails } from './details';
import { contactGaps, deliveryGaps, type Gap } from './disclosures';
import { freshnessText } from './labels';
import { indianDate } from './plan-dates';
import type { PackageTier } from './types';

export interface Todo {
  tone: 'bad' | 'warn' | 'blue';
  text: string;
  detail: string;
  to: SectionKey;
}

export interface TodoFacts {
  tier: PackageTier;
  store: StoreDetails;
  pharmacist: PharmacistDetails;
  /** Public details still to be given. */
  gaps: Gap[];
  /** Records nobody has looked at. Questions include the complaints. */
  waiting: { orders: number; questions: number; complaints: number };
  stock: {
    count: number;
    /** When someone last checked it against the shelf. Empty until then. */
    confirmedAt: string;
    /** Changed since that check. */
    edited: number;
    expired: number;
    breaking: number;
    /** No PTR, selling price or company, at a pharmacy that shows hospital prices. */
    unpriced: number;
  };
  audit: { checks: Record<string, boolean>; signedAt: string | null };
}

/** What needs someone's attention: customers first, then the details the law asks for, then the rest. */
export function getTodos({ tier, store, pharmacist, gaps, waiting, stock, audit }: TodoFacts): Todo[] {
  const todos: Todo[] = [];
  const add = (when: boolean, tone: Todo['tone'], text: string, detail: string, to: SectionKey) => when && todos.push({ tone, text, detail, to });

  add(waiting.orders > 0, 'blue', `Check ${countLabel(waiting.orders, 'order')}`, 'Nothing ships until the pharmacist approves it', 'prescriptions');
  add(waiting.complaints > 0, 'bad', `Confirm ${countLabel(waiting.complaints, 'complaint')}`, 'The law gives you 48 hours', 'inquiries');
  const asked = waiting.questions - waiting.complaints;
  add(asked > 0, 'blue', `Answer ${countLabel(asked, 'question')}`, 'Customers are waiting for a reply', 'inquiries');

  const lacking = (to: Gap['to']) => gaps.filter((g) => g.to === to).map((g) => g.label);
  for (const [to, text] of [
    ['store', 'Complete the store and licence details'],
    ['pharmacist', 'Complete the pharmacist’s details'],
  ] as const)
    add(lacking(to).length > 0, 'bad', text, `Missing: ${lacking(to).join(', ')}`, to);
  add(stock.count === 0, 'bad', 'Add your stock list', 'Import it from billing software or add medicines one at a time', 'stock');
  add(stock.count > 0 && !stock.confirmedAt, 'bad', 'Confirm the stock list', 'Customers see “Not confirmed yet” until someone checks it', 'stock');

  const contact = contactGaps(store);
  add(hasTier(tier, 'growth') && contact.length > 0, 'warn', 'Name a person for complaints', `Customer questions stay closed until then. Missing: ${contact.join(', ')}`, 'store');
  const delivery = deliveryGaps(store, pharmacist);
  add(
    hasTier(tier, 'pro') && delivery.length > 0,
    'warn',
    'Add what home delivery needs',
    `Delivery stays closed until then. Missing: ${delivery.join(', ')}`,
    delivery[0] === 'registered pharmacist' ? 'pharmacist' : 'store'
  );

  const fresh = freshnessText(stock.confirmedAt);
  add(Boolean(stock.confirmedAt) && stock.edited > 0, 'warn', 'Confirm the changes to your stock', `${countLabel(stock.edited, 'medicine')} changed since the last check`, 'stock');
  add(stock.count > 0 && Boolean(stock.confirmedAt) && fresh.status !== 'fresh', fresh.status === 'overdue' ? 'bad' : 'warn', 'Update the stock list', fresh.next, 'stock');
  add(stock.expired > 0, 'bad', `Remove ${countLabel(stock.expired, 'expired medicine')}`, 'Already hidden from customers', 'stock');
  add(stock.breaking > 0, 'bad', `Fix ${countLabel(stock.breaking, 'medicine that breaks a rule', 'medicines that break a rule')}`, 'Price, wording or a banned combination', 'stock');

  add(stock.unpriced > 0, 'warn', `Complete ${countLabel(stock.unpriced, 'medicine')} for the hospital price list`, 'The PTR, price or company is missing', 'stock');

  const until = pharmacist.registrationValidUpto;
  const ended = until < indianDate();
  add(Boolean(until) && until < indianDate(60), ended ? 'bad' : 'warn', 'Renew the pharmacist’s registration', `${ended ? 'Expired' : 'Expires'} on ${formatDateIN(until)}`, 'pharmacist');

  const signed = getAuditStatus(audit.checks, audit.signedAt);
  add(hasTier(tier, 'pro') && !signed.current, 'warn', 'Sign the yearly audit', signed.expired ? 'The last one is over a year old' : `${signed.done} of ${signed.total} checks done`, 'audit');
  return todos;
}
