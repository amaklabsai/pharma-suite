'use client';

import React from 'react';
import { useApp } from '@/components/AppProvider';
import { Empty } from '@/components/ui';
import { formatDateTimeIST } from '@/lib/compliance';
import { usePaged } from '@/lib/use-paged';
import { SectionTitle } from '@/components/SectionTitle';

export function Activity() {
  const { auditLogs } = useApp();
  const { visible, remaining, showMore } = usePaged(auditLogs, '');
  return (
    <>
      <SectionTitle title="Activity">Who changed what, newest first. The last 100 changes are kept.</SectionTitle>
      <div className="mt-8">
        {auditLogs.length === 0 ? (
          <Empty title="No activity yet">Changes to stock, orders and store details appear here.</Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map((log) => (
              <li key={log.id} className="grid gap-x-8 gap-y-1 py-4 leading-snug [overflow-wrap:anywhere] md:grid-cols-[minmax(0,1fr)_240px]">
                <p className="font-medium">
                  {log.summary}
                  {log.entityId && <span className="block text-[0.9375rem] font-normal text-muted">{log.entityId}</span>}
                </p>
                <p className="text-[0.9375rem] text-muted">
                  {formatDateTimeIST(log.createdAt)}
                  <br />
                  {log.actor}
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
