'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { usePathname } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { TierSwitcher } from '@/components/TierSwitcher';
import { STATUTORY_HELPLINES } from '@/lib/compliance';
import { NOT_PROVIDED, fullAddress, isCompany } from '@/lib/disclosures';
import { telHref } from '@/lib/labels';

export function PublicFooter() {
  const pathname = usePathname();
  const { storeProfile: s, isSample, live, answers, delivers, path } = useApp();
  if (pathname.startsWith(path('/dashboard')) || pathname.startsWith(path('/print'))) return null;

  const address = fullAddress(s);

  return (
    <footer className="no-print mt-20 bg-tint pb-24 pt-14 sm:mt-28">
      <div className="wrap [overflow-wrap:anywhere]">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <p className="heading font-semibold">{s.storeName}</p>
            {address && <p className="mt-2 max-w-sm text-muted">{address}</p>}
            <p className="mt-4 text-muted">
              Drug licences
              <br />
              <span className="text-ink">Form 20: {s.form20Number || NOT_PROVIDED}</span>
              <br />
              <span className="text-ink">Form 21: {s.form21Number || NOT_PROVIDED}</span>
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="space-y-1">
              {[
                { href: '/medicines', label: 'Medicines' },
                ...(delivers ? [{ href: '/order', label: 'Home delivery' }] : []),
                ...(answers ? [{ href: '/inquiry', label: 'Ask a question' }] : []),
                { href: '/policies', label: 'Privacy, returns and complaints' },
                // A printed sign lasts for years, so live pages get it once their web address is final.
                ...(live ? [] : [{ href: '/print/qr-standee', label: 'Counter QR sign' }]),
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
          {isSample && <TierSwitcher />}
        </div>

        {isCompany(s) && (
          <div className="mt-10 border-t border-line pt-6 text-[0.9375rem] leading-relaxed">
            <p className="font-semibold">Company details</p>
            <p className="text-muted">
              {s.storeName}. CIN: {s.cinNumber || NOT_PROVIDED}. Registered office: {address || NOT_PROVIDED}. Telephone: {s.phone || NOT_PROVIDED}
              {s.fax && `. Fax: ${s.fax}`}. Email: {s.email || NOT_PROVIDED}. For questions or complaints:{' '}
              {[s.grievanceOfficerName, s.grievanceOfficerEmail].filter(Boolean).join(', ') || NOT_PROVIDED}.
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
