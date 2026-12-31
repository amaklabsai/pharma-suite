'use client';

import React, { useState } from 'react';
import { CaretRight, CheckCircle } from '@phosphor-icons/react';
import { SectionTitle } from '@/components/SectionTitle';
import { Status } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { countLabel, formatDateIN } from '@/lib/compliance';
import type { freshnessText } from '@/lib/labels';
import type { Todo } from '@/lib/todos';
import type { ActivityItem } from './ActivityView';
import { ConfirmStock, type StockCheck } from './ConfirmStock';
import { SectionLink } from './SectionLink';

export interface TodayProps {
  /** Today in words. */
  day: string;
  todos: Todo[];
  fresh: ReturnType<typeof freshnessText>;
  confirmedBy: string;
  activity: ActivityItem[];
  /** Law changes that have not started yet. */
  ahead: { date: string; text: string }[];
  /** The dashboard address of a real pharmacy. The sample has none. */
  home?: string;
  /** Goes above the list, for example that the page is waiting to be checked. */
  children?: React.ReactNode;
}

/** `check` is left out when there is nothing to confirm, or this person can't. */
export function TodayView({ day, todos, fresh, confirmedBy, activity, ahead, home, check, children }: TodayProps & { check?: StockCheck }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <SectionTitle title={todos.length > 0 ? `${countLabel(todos.length, 'thing')} to do` : 'All done for today'}>{day}</SectionTitle>
      {children}

      <div className="mt-8 grid items-start gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {todos.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {todos.map((t) => (
              <li key={t.text}>
                <SectionLink to={t.to} home={home} className="group flex items-center gap-4 py-4">
                  <span className="min-w-0 flex-1 leading-snug">
                    <Status tone={t.tone} className="text-[1.0625rem] font-semibold!">
                      {t.text}
                    </Status>
                    <span className="block pl-4 text-muted [overflow-wrap:anywhere]">{t.detail}</span>
                  </span>
                  <CaretRight size={18} aria-hidden="true" className="shrink-0 text-edge transition-transform group-hover:translate-x-0.5" />
                </SectionLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-3 rounded-panel bg-ok-soft px-5 py-5 font-medium">
            <CheckCircle size={24} weight="fill" aria-hidden="true" className="shrink-0 text-ok" />
            Stock, licence and requests are up to date.
          </p>
        )}

        <section>
          <WeekStrip daysAgo={fresh.daysAgo} className="w-full max-w-sm" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="leading-snug">
              <span className="block font-semibold">Stock list: {fresh.updated.toLowerCase()}</span>
              <span className="text-muted">
                {fresh.next}
                {confirmedBy && `. Last checked by ${confirmedBy}`}
              </span>
            </p>
            {check && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setConfirming(true)}>
                Confirm the list
              </button>
            )}
          </div>
        </section>
      </div>

      <div className="mt-16 grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="heading">Latest activity</h2>
            <SectionLink to="activity" home={home} className="btn btn-text btn-sm">
              See all
            </SectionLink>
          </div>
          {activity.length === 0 ? (
            <p className="mt-3 text-muted">Changes made here will be listed with who made them.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="py-3 leading-snug [overflow-wrap:anywhere]">
                  <p>{a.text}</p>
                  <p className="text-[0.9375rem] text-muted">{a.when}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        {ahead.length > 0 && (
          <section>
            <h2 className="heading">Rule changes ahead</h2>
            <ul className="mt-2 divide-y divide-line">
              {ahead.map((r) => (
                <li key={r.date} className="py-3 leading-snug">
                  <p className="font-medium">{formatDateIN(r.date)}</p>
                  <p className="text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {check && <ConfirmStock check={check} open={confirming} onClose={() => setConfirming(false)} />}
    </>
  );
}
