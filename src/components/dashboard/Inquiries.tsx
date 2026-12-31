'use client';

import React, { useState } from 'react';
import { Empty, Segmented, Status, useToast } from '@/components/ui';
import { formatDateTimeIST } from '@/lib/compliance';
import { INQUIRY_LABEL, telHref } from '@/lib/labels';
import type { InquiryRecord } from '@/lib/types';
import { usePaged } from '@/lib/use-paged';
import { SectionTitle } from '@/components/SectionTitle';
import type { QuestionStore } from './record-stores';

type Filter = 'open' | 'resolved' | 'withdrawn';

const FILTERS: { value: Filter; label: string; match: (i: InquiryRecord) => boolean }[] = [
  { value: 'open', label: 'Open', match: (i) => i.status === 'new' || i.status === 'contacted' },
  { value: 'resolved', label: 'Resolved', match: (i) => i.status === 'resolved' },
  { value: 'withdrawn', label: 'Withdrawn', match: (i) => i.status === 'withdrawn' },
];

export function Inquiries({ store }: { store: QuestionStore }) {
  const { inquiries, notice } = store;
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>('open');
  const rows = inquiries.filter(FILTERS.find((f) => f.value === filter)!.match);
  const { visible, remaining, showMore } = usePaged(rows, filter);

  const [moving, setMoving] = useState<{ id: string; to: InquiryRecord['status'] } | null>(null);
  const isMoving = (i: InquiryRecord, to: InquiryRecord['status']) => moving?.id === i.id && moving.to === to;
  const move = async (i: InquiryRecord, status: InquiryRecord['status'], undo = false) => {
    if (moving) return;
    setMoving({ id: i.id, to: status });
    const problem = await store.setStatus(i, status);
    setMoving(null);
    if (problem) toast(problem, undefined, true);
    else toast(`Marked as ${INQUIRY_LABEL[status].text.toLowerCase()}`, undo ? undefined : () => void move(i, i.status, true));
  };

  return (
    <>
      <SectionTitle title="Questions and complaints">Confirm complaints within 48 hours and settle them within 1 month.</SectionTitle>
      <Segmented<Filter>
        label="Show"
        className="mt-7"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((f) => ({ value: f.value, label: `${f.label} (${inquiries.filter(f.match).length})` }))}
      />
      <div className="mt-6">
        {rows.length === 0 ? (
          <Empty title={filter === 'open' ? 'Nothing waiting' : 'Nothing here yet'}>
            {filter === 'open' ? 'New questions from the website appear here.' : undefined}
          </Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map((i) => {
              const withdrawn = i.status === 'withdrawn';
              return (
                <li key={i.id} className="grid gap-x-10 gap-y-3 py-5 [overflow-wrap:anywhere] md:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="min-w-0">
                    <Status tone={i.topic === 'complaint' && i.status === 'new' ? 'bad' : INQUIRY_LABEL[i.status].tone} className="text-[0.9375rem]">
                      {i.topic === 'complaint' ? `Complaint, ${INQUIRY_LABEL[i.status].text.toLowerCase()}` : INQUIRY_LABEL[i.status].text}
                    </Status>
                    <h2 className="heading mt-1">{withdrawn ? 'Details removed' : i.medicineQuery}</h2>
                    {!withdrawn && i.notes && <p className="mt-1">{i.notes}</p>}
                    <p className="mt-2 text-[0.9375rem] text-muted">
                      {i.referenceCode}, {formatDateTimeIST(i.createdAt)}
                      <br />
                      Consent in {i.consentLanguage === 'hi' ? 'Hindi' : 'English'}, notice {i.consentNoticeVersion}
                      {i.submittedFor === 'guardian' && ', given by a parent or guardian'}
                    </p>
                  </div>
                  {withdrawn ? (
                    <p className="text-muted">This person withdrew consent. Do not contact them.</p>
                  ) : (
                    <div>
                      <p className="font-semibold">{i.patientName}</p>
                      <p>
                        <a className="link" href={telHref(i.phone)}>
                          {i.phone}
                        </a>
                        {i.preferredContact === 'phone' && i.email && <span className="text-muted"> (preferred)</span>}
                      </p>
                      {i.email && (
                        <p>
                          <a className="link" href={`mailto:${i.email}?subject=${encodeURIComponent(i.referenceCode)}`}>
                            {i.email}
                          </a>
                          {i.preferredContact === 'email' && <span className="text-muted"> (preferred)</span>}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {i.status === 'new' && (
                          <button type="button" className="btn btn-primary btn-sm" aria-busy={isMoving(i, 'contacted')} onClick={() => void move(i, 'contacted')}>
                            Mark contacted
                          </button>
                        )}
                        {i.status !== 'resolved' ? (
                          <button type="button" className="btn btn-soft btn-sm" aria-busy={isMoving(i, 'resolved')} onClick={() => void move(i, 'resolved')}>
                            Mark resolved
                          </button>
                        ) : (
                          <button type="button" className="btn btn-soft btn-sm" aria-busy={isMoving(i, 'contacted')} onClick={() => void move(i, 'contacted')}>
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {remaining > 0 && (
          <button type="button" className="btn btn-soft mt-6" onClick={showMore}>
            Show more ({remaining} left)
          </button>
        )}
        {notice && <p className="mt-6 text-muted">{notice}</p>}
      </div>
    </>
  );
}
