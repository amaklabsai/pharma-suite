'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { List, Phone } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { Sheet } from '@/components/Sheet';
import { cx } from '@/components/ui';
import { hasTier } from '@/lib/compliance';
import { telHref } from '@/lib/labels';

export function PublicHeader() {
  const pathname = usePathname();
  const { storeProfile, packageTier } = useApp();
  const [open, setOpen] = useState(false);

  if (pathname.startsWith('/dashboard') || pathname.startsWith('/print')) return null;

  const links = [
    { href: '/medicines', label: 'Medicines' },
    ...(hasTier(packageTier, 'pro') ? [{ href: '/order', label: 'Home delivery' }] : []),
    ...(hasTier(packageTier, 'growth') ? [{ href: '/inquiry', label: 'Ask a question' }] : []),
    { href: '/#pharmacy', label: 'Licence and pharmacist' },
  ];

  return (
    <header className={cx('bar no-print sticky top-0 z-40', pathname === '/' && 'after:hidden')}>
      <div className="wrap flex min-h-16 items-center gap-6">
        <Link href="/" className="mr-auto min-w-0 truncate py-3 text-[1.1875rem] font-bold tracking-[-0.015em]">
          {storeProfile.storeName}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? 'page' : undefined}
              className={cx(
                'whitespace-nowrap rounded-[10px] px-3 py-2 font-medium transition-colors hover:text-ink',
                pathname === l.href ? 'text-ink' : 'text-muted'
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <a href={telHref(storeProfile.phone)} className="btn btn-soft btn-sm hidden shrink-0 sm:inline-flex">
          <Phone size={18} aria-hidden="true" />
          Call
        </a>
        <button type="button" onClick={() => setOpen(true)} className="btn btn-soft btn-sm shrink-0 lg:hidden">
          <List size={18} aria-hidden="true" />
          Menu
        </button>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Menu">
        <nav aria-label="Main menu">
          <ul className="divide-y divide-line">
            {[...links, { href: '/policies', label: 'Privacy, returns and complaints' }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block py-4 text-lg font-medium">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a href={telHref(storeProfile.phone)} className="btn btn-primary mt-4 w-full">
          <Phone size={20} aria-hidden="true" />
          Call the pharmacy
        </a>
      </Sheet>
    </header>
  );
}
