'use client';

import React from 'react';
import { SectionTitle } from '@/components/SectionTitle';
import { Empty } from '@/components/ui';
import { usePaged } from '@/lib/use-paged';

/** One thing somebody did, already in words. */
export interface ActivityItem {
  id: string;
  text: string;
  /** The medicine code or reference it was about. */
  about: string;
  when: string;
  who: string;
}

export function ActivityView({ items, children }: { items: ActivityItem[]; children: React.ReactNode }) {
  const { visible, remaining, showMore } = usePaged(items, '');
  return (
    <>
      <SectionTitle title="Activity">{children}</SectionTitle>
      <div className="mt-8">
        {items.length === 0 ? (
          <Empty title="No activity yet">Changes to stock, orders and store details appear here.</Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map((a) => (
              <li key={a.id} className="grid gap-x-8 gap-y-1 py-4 leading-snug [overflow-wrap:anywhere] md:grid-cols-[minmax(0,1fr)_240px]">
                <p className="font-medium">
                  {a.text}
                  {a.about && <span className="block text-[0.9375rem] font-normal text-muted">{a.about}</span>}
                </p>
                <p className="text-[0.9375rem] text-muted">
                  {a.when}
                  <br />
                  {a.who}
                </p>
              </li>
            ))}
          </ul>
        )}
        {remaining > 0 && (
          <button type="button" className="btn btn-soft mt-6" onClick={showMore}>
            Show more
          </button>
        )}
      </div>
    </>
  );
}
