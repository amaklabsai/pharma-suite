import React from 'react';
import Link from 'next/link';
import { Status, type Tone } from '@/components/ui';
import { formatDateIN, hasTier } from '@/lib/compliance';
import { contactGaps, deliveryGaps, type Gap } from '@/lib/disclosures';
import type { Details } from '@/lib/pharmacy';
import { indianDate } from '@/lib/plan-dates';
import type { PackageTier } from '@/lib/types';

/** What still has to be added. The first three stop the page from being published; the rest don't. */
export function SetupList({ slug, tier, details: { store, pharmacist }, gaps }: { slug: string; tier: PackageTier; details: Details; gaps: Gap[] }) {
  const items: { tone: Tone; text: string; detail: string; page?: 'store' | 'pharmacist' }[] = [];
  const lacking = (to: Gap['to']) => {
    const labels = gaps.filter((g) => g.to === to).map((g) => g.label);
    return labels.length > 0 && `Missing: ${labels.join(', ')}`;
  };
  const add = (tone: Tone, text: string, detail: string | false, page?: 'store' | 'pharmacist') => detail && items.push({ tone, text, detail, page });

  add('bad', 'Complete the store and licence details', lacking('store'), 'store');
  add('bad', 'Complete the pharmacist’s details', lacking('pharmacist'), 'pharmacist');
  add('bad', 'Add and confirm the stock list', lacking('stock') && 'You can’t add stock here yet. We are still connecting it.');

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
      {items.map(({ tone, text, detail, page }) => {
        const body = (
          <>
            <Status tone={tone} className="text-[1.0625rem] font-semibold! group-hover:underline">
              {text}
            </Status>
            <span className="block pl-4 text-muted [overflow-wrap:anywhere]">{detail}</span>
          </>
        );
        return (
          <li key={text} className="leading-snug">
            {page ? (
              <Link href={`/pharmacies/${slug}/${page}`} className="group block py-4">
                {body}
              </Link>
            ) : (
              <div className="py-4">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
