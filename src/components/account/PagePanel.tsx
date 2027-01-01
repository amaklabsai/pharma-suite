import React from 'react';
import Link from 'next/link';
import { Note } from '@/components/ui';
import { getTakeDownReason, type Membership } from '@/lib/access';
import { ownUrl, publicUrl } from '@/lib/business';
import { countLabel, formatDateIN } from '@/lib/compliance';
import { PublishButton } from './PublishButton';

interface Props {
  membership: Membership;
  /** How many public details are still missing. */
  missing: number;
  /** Also when the page is live and nothing is wrong. */
  always?: boolean;
}

/** Whether customers can see the page, what stands in the way, and the owner's button to change it. */
export async function PagePanel({ membership: { pharmacy: p, role }, missing, always }: Props) {
  const owner = role === 'owner';
  const takenDown = p.status === 'suspended' && (await getTakeDownReason(p.id));
  const title = {
    live: 'Your page is live',
    draft: missing > 0 ? `${countLabel(missing, 'detail')} to add before publishing` : p.checkNote ? 'Something to correct' : p.checked ? 'Ready to publish' : 'Ready to be checked',
    waiting: 'Your pharmacy is being checked',
    suspended: 'Your page was taken down',
    unpaid: 'Your page is hidden',
  }[p.status];
  const ready = p.status === 'draft' && missing === 0 && !p.lapsed;

  return (
    <>
      {p.lapsed && (
        <Note tone="bad" className="mt-6">
          The plan ended on {formatDateIN(p.paidUntil)}. Stock and details can’t be edited until it is renewed or moved to Starter, which is free.
          {p.status === 'live' && ' The public page stays up for 30 days after that date.'}
        </Note>
      )}
      {p.rechecking && (
        <Note tone="blue" className="mt-6">
          You changed the name, licence or address, so we are checking the new details.{p.status === 'live' && ' The page stays up meanwhile.'}
        </Note>
      )}
      {(always || p.status !== 'live') && (
        <section className="mt-6 rounded-panel bg-tint p-6 [overflow-wrap:anywhere]">
          <h2 className="heading">{title}</h2>
          <div className="mt-1.5 max-w-[60ch] space-y-1 text-muted">
            {p.status === 'live' && (
              <p>
                Customers see it at{' '}
                <Link href={p.ownAddress ? ownUrl(p.slug) : `/site/${p.slug}`} className="link">
                  {(p.ownAddress ? ownUrl : publicUrl)(p.slug).replace(/^https?:\/\//, '')}
                </Link>
                .
              </p>
            )}
            {takenDown && (
              <>
                <p className="text-ink">{takenDown}</p>
                <p>Customers can’t see the page until the platform restores it.</p>
              </>
            )}
            {p.checkNote && (
              <>
                <p className="text-ink">We checked the pharmacy and sent it back: {p.checkNote}</p>
                <p>Correct it, then send it again.</p>
              </>
            )}
            {p.status === 'waiting' && (
              <p>
                We look at the licence details, then put the page live. Come back here to see the result. You can keep editing: if you change the name, licence or address,
                we check the new details.
              </p>
            )}
            {p.status === 'draft' && missing > 0 && <p>{always ? 'Today lists what is missing.' : 'The list below says what is missing.'} Customers can’t see the page yet.</p>}
            {ready && !p.checked && !p.checkNote && <p>We look at the licence details before a page first goes live. After that you publish it and take it down yourself.</p>}
            {ready && p.checked && <p>Customers can’t see the page yet.</p>}
          </div>
          {owner && ready && <PublishButton pharmacyId={p.id} action={p.checked ? 'publish' : 'send'} />}
          {owner && always && p.status === 'live' && <PublishButton pharmacyId={p.id} action="unpublish" />}
        </section>
      )}
    </>
  );
}
