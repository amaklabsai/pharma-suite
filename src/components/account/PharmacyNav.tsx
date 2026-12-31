'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';

const unsaved = () => document.querySelector('[data-dirty="true"]') !== null;

export function PharmacyNav({ slug }: { slug: string }) {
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

  return (
    <nav aria-label="Pharmacy" className="scroll-x mb-10 mt-5">
      <ul className="flex w-max gap-1 rounded-control bg-tint p-1">
        {[
          [home, 'Overview'],
          [`${home}/stock`, 'Stock'],
          [`${home}/store`, 'Store and licence'],
          [`${home}/pharmacist`, 'Pharmacist'],
        ].map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className={cx(
                'flex min-h-11 items-center whitespace-nowrap rounded-[9px] px-3.5 pt-[3px] text-[0.9375rem] font-medium',
                pathname === href ? 'bg-white text-ink shadow-[0_1px_3px_rgb(21_24_30/0.16)]' : 'text-muted hover:text-ink'
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
