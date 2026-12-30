'use client';

import React from 'react';
import { CaretRight, CheckCircle } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { Status, useToast, type Tone } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { countLabel, formatDateIN, formatDateTimeIST, getAuditStatus, hasTier, isExpired, validateMedicineItem } from '@/lib/compliance';
import { RULE_CHANGES, freshnessText, localDate } from '@/lib/labels';
import { SectionTitle, type SectionKey } from './Dashboard';

interface Todo {
  tone: Tone;
  text: string;
  detail: string;
  to: SectionKey;
}

const daysUntil = (ymd: string) => Math.ceil((new Date(`${ymd}T23:59:59`).getTime() - Date.now()) / 86400000);

export function Today() {
  const app = useApp();
  const { storeProfile: s, pharmacistProfile: p, medicines, inquiries, rxOrders, auditLogs, packageTier, refreshStockTimestamp } = app;
  const toast = useToast();
  const fresh = freshnessText(s.stockLastUpdatedAt);

  const todos: Todo[] = [];
  const add = (when: boolean, tone: Tone, text: string, detail: string, to: SectionKey) => when && todos.push({ tone, text, detail, to });

  if (hasTier(packageTier, 'pro')) {
    const waiting = rxOrders.filter((o) => o.verificationStatus === 'pending').length;
    add(waiting > 0, 'blue', `Check ${countLabel(waiting, 'prescription')}`, 'Nothing ships until you approve it', 'prescriptions');
  }
  if (hasTier(packageTier, 'growth')) {
    const fresh48 = inquiries.filter((i) => i.status === 'new');
    const complaints = fresh48.filter((i) => i.topic === 'complaint').length;
    add(complaints > 0, 'bad', `Confirm ${countLabel(complaints, 'complaint')}`, 'The law gives you 48 hours', 'inquiries');
    add(fresh48.length - complaints > 0, 'blue', `Answer ${countLabel(fresh48.length - complaints, 'question')}`, 'Customers are waiting for a reply', 'inquiries');
  }
  add(fresh.status !== 'fresh', fresh.status === 'overdue' ? 'bad' : 'warn', 'Update the stock list', fresh.next, 'stock');

  const expired = medicines.filter((m) => isExpired(m)).length;
  const broken = medicines.filter((m) => !isExpired(m) && validateMedicineItem(m).some((i) => i.severity === 'error')).length;
  add(expired > 0, 'bad', `Remove ${countLabel(expired, 'expired medicine')}`, 'Already hidden from customers', 'stock');
  add(broken > 0, 'bad', `Fix ${countLabel(broken, 'medicine that breaks a rule', 'medicines that break a rule')}`, 'Price, wording or a banned combination', 'stock');

  const missingLicence = [
    !s.form20Number && 'Form 20 number',
    !s.form21Number && 'Form 21 number',
    !s.licenceHolderName && 'licence holder',
    !s.premisesAddress && 'address',
    (s.entityType === 'pvt_ltd' || s.entityType === 'ltd') && !s.cinNumber && 'CIN',
  ].filter(Boolean);
  add(missingLicence.length > 0, 'bad', 'Complete the licence details', `Missing: ${missingLicence.join(', ')}`, 'store');
  add(!p.fullName || !p.registrationNumber, 'bad', 'Add the registered pharmacist', 'Name and registration number must be public', 'pharmacist');
  add(!p.photoUrl, 'warn', 'Add the pharmacist’s photo', 'The directive asks for a plain identification photo', 'pharmacist');
  const validFor = p.registrationValidUpto ? daysUntil(p.registrationValidUpto) : Infinity;
  add(
    validFor < 60,
    validFor < 0 ? 'bad' : 'warn',
    'Renew the pharmacist’s registration',
    `${validFor < 0 ? 'Expired' : 'Expires'} on ${formatDateIN(p.registrationValidUpto)}`,
    'pharmacist'
  );
  if (hasTier(packageTier, 'pro')) {
    const audit = getAuditStatus(s.darkPatternAuditState, s.darkPatternAuditCompletedAt);
    add(!audit.current, 'warn', 'Sign the yearly audit', audit.expired ? 'The last one is over a year old' : `${audit.done} of ${audit.total} checks done`, 'audit');
  }

  const upcoming = RULE_CHANGES.filter((r) => r.date >= localDate());

  return (
    <>
      <SectionTitle title={todos.length > 0 ? `${countLabel(todos.length, 'thing')} to do` : 'All done for today'}>
        {new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
      </SectionTitle>

      <div className="mt-8 grid items-start gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {todos.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {todos.map((t) => (
              <li key={t.text}>
                <a href={`#${t.to}`} className="group flex items-center gap-4 py-4">
                  <span className="min-w-0 flex-1 leading-snug">
                    <Status tone={t.tone} className="text-[1.0625rem] font-semibold!">
                      {t.text}
                    </Status>
                    <span className="block pl-4 text-muted [overflow-wrap:anywhere]">{t.detail}</span>
                  </span>
                  <CaretRight size={18} aria-hidden="true" className="shrink-0 text-edge transition-transform group-hover:translate-x-0.5" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-3 rounded-panel bg-ok-soft px-5 py-5 font-medium">
            <CheckCircle size={24} weight="fill" aria-hidden="true" className="text-ok" />
            Stock, licence and requests are up to date.
          </p>
        )}

        <section>
          <WeekStrip daysAgo={fresh.daysAgo} className="w-full max-w-sm" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="leading-snug">
              <span className="block font-semibold">Stock list: {fresh.updated.toLowerCase()}</span>
              <span className="text-muted">{fresh.next}</span>
            </p>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => {
                refreshStockTimestamp();
                toast('Stock list marked as checked today');
              }}
            >
              I checked it today
            </button>
          </div>
        </section>
      </div>

      <div className="mt-16 grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="heading">Latest activity</h2>
            <a href="#activity" className="btn btn-text btn-sm">
              See all
            </a>
          </div>
          {auditLogs.length === 0 ? (
            <p className="mt-3 text-muted">Changes made here will be listed with who made them.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {auditLogs.slice(0, 4).map((log) => (
                <li key={log.id} className="py-3 leading-snug [overflow-wrap:anywhere]">
                  <p>{log.summary}</p>
                  <p className="text-[0.9375rem] text-muted">{formatDateTimeIST(log.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        {upcoming.length > 0 && (
          <section>
            <h2 className="heading">Rule changes ahead</h2>
            <ul className="mt-2 divide-y divide-line">
              {upcoming.map((r) => (
                <li key={r.date} className="py-3 leading-snug">
                  <p className="font-medium">{formatDateIN(r.date)}</p>
                  <p className="text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
