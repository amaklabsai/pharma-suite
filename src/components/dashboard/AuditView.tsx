'use client';

import React, { useState } from 'react';
import { SectionTitle } from '@/components/SectionTitle';
import { Check, Note, useToast } from '@/components/ui';
import { DARK_PATTERNS_13, countLabel, formatDateIN, getAuditStatus } from '@/lib/compliance';
import { toIndianDate } from '@/lib/plan-dates';
import { SectionLink } from './SectionLink';

/** The 13 practices in the 2023 guidelines, asked as statements a store owner can confirm. */
const STATEMENT: Record<string, string> = {
  'dp-01': 'We never invent urgency, countdowns or low stock',
  'dp-02': 'Nothing is added to an order unless the customer chose it',
  'dp-03': 'We never make people feel guilty for saying no',
  'dp-04': 'People can see stock and licence details without signing up',
  'dp-05': 'We do not run refills or subscriptions that are hard to cancel',
  'dp-06': 'Saying no is as easy to see and press as saying yes',
  'dp-07': 'The price and medicine shown are what the customer gets',
  'dp-08': 'The full price and the return cost are shown before ordering',
  'dp-09': 'Any paid placement or advert is clearly marked',
  'dp-10': 'We do not keep asking after someone has said no',
  'dp-11': 'Our wording is plain, and consent boxes start empty',
  'dp-12': 'We never charge again without fresh consent',
  'dp-13': 'The site has no fake warnings, hidden trackers or trick downloads',
};

interface Props {
  saved: Record<string, boolean>;
  signedAt: string | null;
  /** Discounted medicines with no 30-day low price. They have to be put right first. */
  noHistory?: number;
  /** Why this person can only read it. */
  locked?: string;
  home?: string;
  /** Each resolves to a message when it could not be saved, or null when it was. */
  onTick: (checks: Record<string, boolean>) => Promise<string | null>;
  onSign: (checks: Record<string, boolean>) => Promise<string | null>;
}

export function AuditView({ saved, signedAt, noHistory = 0, locked, home, onTick, onSign }: Props) {
  const toast = useToast();
  const [checks, setChecks] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const audit = getAuditStatus(checks, signedAt);
  const signedOn = signedAt && formatDateIN(toIndianDate(signedAt));

  const tick = async (id: string, on: boolean) => {
    const next = { ...checks, [id]: on };
    setChecks(next);
    setProblem((await onTick(next)) ?? '');
  };
  const sign = async () => {
    setBusy(true);
    const message = await onSign(checks);
    setBusy(false);
    setProblem(message ?? '');
    if (!message) toast('Audit signed and published');
  };

  return (
    <>
      <SectionTitle title="Yearly audit">
        Confirm the site avoids the 13 unfair design practices (dark patterns). Customers see the signed certificate on the policies page.
      </SectionTitle>

      <Note tone={audit.current ? 'ok' : 'warn'} className="mt-7">
        <p className="font-semibold">
          {audit.current ? `Signed on ${signedOn}` : audit.expired ? `The last audit was signed on ${signedOn}. A new one is due.` : `${audit.done} of ${audit.total} confirmed`}
        </p>
        {audit.current && <p>Next one due by {formatDateIN(toIndianDate(new Date(new Date(signedAt!).getTime() + 365 * 86400000).toISOString()))}.</p>}
      </Note>
      {locked && <Note className="mt-4">{locked}</Note>}

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {DARK_PATTERNS_13.map((d) => (
          <li key={d.id}>
            <Check className="py-1" checked={Boolean(checks[d.id])} disabled={Boolean(locked) || busy} onChange={(v) => void tick(d.id, v)} hint={d.name}>
              {STATEMENT[d.id]}
            </Check>
          </li>
        ))}
      </ul>

      {noHistory > 0 && (
        <Note tone="warn" className="mt-6">
          {countLabel(noHistory, 'discounted medicine has', 'discounted medicines have')} no 30-day low price. Add it in{' '}
          <SectionLink to="stock" home={home} className="link">
            Stock
          </SectionLink>{' '}
          before signing.
        </Note>
      )}
      {problem && (
        <Note tone="bad" role="alert" className="mt-6">
          {problem}
        </Note>
      )}

      {!locked && (
        <>
          <button type="button" className="btn btn-primary mt-7" disabled={busy || audit.done < audit.total || noHistory > 0} aria-busy={busy} onClick={() => void sign()}>
            {signedAt ? 'Sign again with today’s date' : 'Sign with today’s date'}
          </button>
          {audit.done < audit.total && <p className="mt-2 text-muted">Confirm all {audit.total} to sign.</p>}
        </>
      )}
    </>
  );
}
