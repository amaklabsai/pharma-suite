'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';

const unsaved = () => document.querySelector('[data-dirty="true"]') !== null;

/** Counts are of what is waiting. Undefined leaves the tab out. */
export function PharmacyNav({ slug, questions, orders }: { slug: string; questions?: number; orders?: number }) {
  const pathname = usePathname();
  const home = `/pharmacies/${slug}`;

  // Forms mark themselves with data-dirty. Any link, or closing the tab, asks before losing the changes.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || !unsaved() || link.getAttribute('href')?.startsWith('#')) return;
      if (window.confirm('Leave without saving your changes?')) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onClose = (e: BeforeUnloadEvent) => {
      if (unsaved()) e.preventDefault();
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onClose);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onClose);
    };
  }, []);

  useEffect(() => {
    document.querySelector('[data-active-tab="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [pathname]);

  const isOn = (href: string) => pathname === href || (href !== home && pathname.startsWith(`${href}/`));
  const tabs: { href: string; label: string; waiting?: number }[] = [
    { href: home, label: 'Overview' },
    ...(questions === undefined ? [] : [{ href: `${home}/questions`, label: 'Questions', waiting: questions }]),
    ...(orders === undefined ? [] : [{ href: `${home}/orders`, label: 'Orders', waiting: orders }]),
    { href: `${home}/stock`, label: 'Stock' },
    { href: `${home}/store`, label: 'Store and licence' },
    { href: `${home}/pharmacist`, label: 'Pharmacist' },
  ];

  return (
    <nav aria-label="Pharmacy" className="no-print scroll-x mb-10 mt-5">
      <ul className="flex w-max gap-1 rounded-control bg-tint p-1">
        {tabs.map(({ href, label, waiting = 0 }) => (
          <li key={href} data-active-tab={isOn(href)}>
            <Link
              href={href}
              aria-current={isOn(href) ? 'page' : undefined}
              className={cx(
                'flex min-h-11 items-center whitespace-nowrap rounded-[9px] px-3.5 pt-[3px] text-[0.9375rem] font-medium',
                isOn(href) ? 'bg-white text-ink shadow-[0_1px_3px_rgb(21_24_30/0.16)]' : 'text-muted hover:text-ink'
              )}
            >
              {label}
              {waiting > 0 && (
                <span className="ml-2 min-w-6 rounded-full bg-blue px-1.5 text-center text-sm font-semibold leading-6 text-white">
                  {waiting}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
