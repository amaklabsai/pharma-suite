'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Check, Note, useToast } from '@/components/ui';
import { DARK_PATTERNS_13, countLabel, formatDateIN, getAuditStatus } from '@/lib/compliance';
import { SectionTitle } from '@/components/SectionTitle';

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

export function Audit() {
  const { storeProfile: s, medicines, updateDarkPatternAudit } = useApp();
  const toast = useToast();
  const [checks, setChecks] = useState(s.darkPatternAuditState);
  const audit = getAuditStatus(checks, s.darkPatternAuditCompletedAt);
  const noHistory = medicines.filter((m) => m.sellingPrice > 0 && m.sellingPrice < m.mrp && !(m.priorPrice30d > 0));

  return (
    <>
      <SectionTitle title="Yearly audit">
        Confirm the site avoids the 13 unfair design practices (dark patterns). Customers see the signed certificate on the policies page.
      </SectionTitle>

      <Note tone={audit.current ? 'ok' : 'warn'} className="mt-7">
        <p className="font-semibold">
          {audit.current
            ? `Signed on ${formatDateIN(audit.signedAt!)}`
            : audit.expired
              ? `The last audit was signed on ${formatDateIN(audit.signedAt!)}. A new one is due.`
              : `${audit.done} of ${audit.total} confirmed`}
        </p>
        {audit.current && <p>Next one due by {formatDateIN(new Date(new Date(audit.signedAt!).getTime() + 365 * 86400000).toISOString())}.</p>}
      </Note>

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {DARK_PATTERNS_13.map((d) => (
          <li key={d.id}>
            <Check
              className="py-1"
              checked={Boolean(checks[d.id])}
              onChange={(v) => {
                const next = { ...checks, [d.id]: v };
                setChecks(next);
                updateDarkPatternAudit(next);
              }}
              hint={d.name}
            >
              {STATEMENT[d.id]}
            </Check>
          </li>
        ))}
      </ul>

      {noHistory.length > 0 && (
        <Note tone="warn" className="mt-6">
          {countLabel(noHistory.length, 'discounted medicine has', 'discounted medicines have')} no 30-day low price. Add it in{' '}
          <a href="#stock" className="link">
            Stock
          </a>{' '}
          before signing.
        </Note>
      )}

      <button
        type="button"
        className="btn btn-primary mt-7"
        disabled={audit.done < audit.total || noHistory.length > 0}
        onClick={() => {
          updateDarkPatternAudit(checks, true);
          toast('Audit signed and published');
        }}
      >
        {audit.signedAt ? 'Sign again with today’s date' : 'Sign with today’s date'}
      </button>
      {audit.done < audit.total && <p className="mt-2 text-muted">Confirm all {audit.total} to sign.</p>}
    </>
  );
}
