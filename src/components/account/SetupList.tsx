import React from 'react';
import Link from 'next/link';
import { Status, type Tone } from '@/components/ui';
import { countLabel, formatDateIN, hasTier } from '@/lib/compliance';
import { contactGaps, deliveryGaps, type Gap } from '@/lib/disclosures';
import { freshnessText } from '@/lib/labels';
import type { Details, Waiting } from '@/lib/pharmacy';
import { indianDate } from '@/lib/plan-dates';
import type { PackageTier } from '@/lib/types';

type Page = Gap['to'] | 'questions' | 'orders';

interface Props {
  slug: string;
  tier: PackageTier;
  details: Details;
  gaps: Gap[];
  waiting: Waiting;
}

/** What needs someone's attention: customers first, then what stops the page from being published, then the rest. */
export function SetupList({ slug, tier, details: { store, pharmacist }, gaps, waiting: { questions, orders } }: Props) {
  const items: { tone: Tone; text: string; detail: string; page: Page }[] = [];
  const lacking = (to: Gap['to']) => {
    const labels = gaps.filter((g) => g.to === to).map((g) => g.label);
    return labels.length > 0 && `Missing: ${labels.join(', ')}`;
  };
  const add = (tone: Tone, text: string, detail: string | false, page: Page) => detail && items.push({ tone, text, detail, page });

  const complaints = questions?.complaints ?? 0;
  const asked = (questions?.new ?? 0) - complaints;
  add('bad', `Confirm ${countLabel(complaints, 'new complaint')}`, complaints > 0 && 'Reply within 48 hours and settle it within 1 month.', 'questions');
  add('warn', `Answer ${countLabel(asked, 'new question')}`, asked > 0 && 'Customers are waiting for a call or an email.', 'questions');
  const pending = orders?.new ?? 0;
  add('warn', `Check ${countLabel(pending, 'delivery order')}`, pending > 0 && 'The registered pharmacist approves each one before it leaves the store.', 'orders');

  add('bad', 'Complete the store and licence details', lacking('store'), 'store');
  add('bad', 'Complete the pharmacist’s details', lacking('pharmacist'), 'pharmacist');
  add('bad', 'Add and confirm the stock list', lacking('stock'), 'stock');
  const fresh = freshnessText(store.stockLastUpdatedAt);
  add('warn', 'Check the stock list', Boolean(store.stockLastUpdatedAt) && fresh.status !== 'fresh' && `${fresh.updated}. ${fresh.next}.`, 'stock');

  const contact = contactGaps(store);
  add('warn', 'Name a person for complaints', hasTier(tier, 'growth') && contact.length > 0 && `Customer questions stay closed until then. Missing: ${contact.join(', ')}`, 'store');
  const delivery = deliveryGaps(store, pharmacist);
  add(
    'warn',
    'Add what home delivery needs',
    hasTier(tier, 'pro') && delivery.length > 0 && `Delivery stays closed until then. Missing: ${delivery.join(', ')}`,
    delivery[0] === 'registered pharmacist' ? 'pharmacist' : 'store'
  );
  const until = pharmacist.registrationValidUpto;
  const ended = until < indianDate();
  add(ended ? 'bad' : 'warn', 'Renew the pharmacist’s registration', Boolean(until) && until < indianDate(60) && `${ended ? 'Expired' : 'Expires'} on ${formatDateIN(until)}`, 'pharmacist');

  if (items.length === 0) return null;
  return (
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {items.map(({ tone, text, detail, page }) => (
        <li key={text} className="leading-snug">
          <Link href={`/pharmacies/${slug}/${page}`} className="group block py-4">
            <Status tone={tone} className="text-[1.0625rem] font-semibold! group-hover:underline">
              {text}
            </Status>
            <span className="block pl-4 text-muted [overflow-wrap:anywhere]">{detail}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
