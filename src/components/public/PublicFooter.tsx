'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { TierSwitcher } from '@/components/TierSwitcher';
import { STATUTORY_HELPLINES, hasTier } from '@/lib/compliance';
import { telHref } from '@/lib/labels';

export function PublicFooter() {
  const pathname = usePathname();
  const { storeProfile: s, packageTier } = useApp();
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/print')) return null;

  const company = s.entityType === 'pvt_ltd' || s.entityType === 'ltd';
  const address = [s.premisesAddress, s.revenueDistrict, `${s.stateName} ${s.pincode}`].filter(Boolean).join(', ');

  return (
    <footer className="no-print mt-20 bg-tint pb-24 pt-14 sm:mt-28">
      <div className="wrap [overflow-wrap:anywhere]">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <p className="heading font-semibold">{s.storeName}</p>
            <p className="mt-2 max-w-sm text-muted">{address}</p>
            <p className="mt-4 text-muted">
              Drug licences
              <br />
              <span className="text-ink">Form 20: {s.form20Number || 'not published yet'}</span>
              <br />
              <span className="text-ink">Form 21: {s.form21Number || 'not published yet'}</span>
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="space-y-1">
              {[
                { href: '/medicines', label: 'Medicines' },
                ...(hasTier(packageTier, 'pro') ? [{ href: '/order', label: 'Home delivery' }] : []),
                ...(hasTier(packageTier, 'growth') ? [{ href: '/inquiry', label: 'Ask a question' }] : []),
                { href: '/policies', label: 'Privacy, returns and complaints' },
                { href: '/print/qr-standee', label: 'Counter QR sign' },
                { href: '/dashboard', label: 'Store sign in' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-1.5 font-medium hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <TierSwitcher />
        </div>

        {company && (
          <div className="mt-10 border-t border-line pt-6 text-[0.9375rem] leading-relaxed">
            <p className="font-semibold">Company details</p>
            <p className="text-muted">
              {s.storeName}. CIN {s.cinNumber || 'not published yet'}. Registered office: {address}. Telephone {s.phone}
              {s.fax && `, fax ${s.fax}`}. Email {s.email}. For questions or complaints: {s.grievanceOfficerName},{' '}
              {s.grievanceOfficerEmail}.
            </p>
          </div>
        )}

        <p className="mt-10 border-t border-line pt-6 text-[0.9375rem] text-muted">
          Side effect from a medicine?{' '}
          <a className="link" href={telHref(STATUTORY_HELPLINES.pvpiPhone)}>
            {STATUTORY_HELPLINES.pvpiPhone}
          </a>
          . Drug misuse helpline{' '}
          <a className="link" href={telHref(STATUTORY_HELPLINES.manasPhone)}>
            {STATUTORY_HELPLINES.manasPhone}
          </a>
          . Consumer helpline{' '}
          <a className="link" href={telHref(STATUTORY_HELPLINES.nchPhone)}>
            {STATUTORY_HELPLINES.nchPhone}
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
