'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';
import { PEOPLE, SECTIONS, okToLeave, sectionHref } from '@/components/dashboard/sections';
import { browserClient } from '@/lib/supabase/browser';
import { SignOutButton } from './SignOutButton';

interface Counts {
  questions: number;
  orders: number;
}

interface Props {
  pharmacyId: string;
  slug: string;
  name: string;
  /** Whether customers can see the page. */
  live: boolean;
  status: React.ReactNode;
  packageName: string;
  person: { name: string; email: string };
  waiting: Counts;
  /** When the server drew this, so a fresher count from it wins over an older one read here. */
  drawnAt: number;
  children: React.ReactNode;
}

const MENU = [...SECTIONS, PEOPLE];

/** The menu around every page of one pharmacy. It stays in place while the page inside it changes. */
export function PharmacyFrame({ pharmacyId, slug, name, live, status, packageName, person, waiting, drawnAt, children }: Props) {
  const pathname = usePathname();
  const home = `/pharmacies/${slug}`;
  const [newer, setNewer] = useState<(Counts & { after: number }) | null>(null);
  const { questions, orders } = newer?.after === drawnAt ? newer : waiting;

  // The menu is not drawn again when the page changes, so it counts by itself: on each page, every minute, and on coming back to the tab.
  useEffect(() => {
    let current = true;
    const look = async () => {
      if (document.visibilityState !== 'visible') return;
      const count = (table: string, match: Record<string, string>) =>
        browserClient().from(table).select('id', { count: 'exact', head: true }).match({ pharmacy_id: pharmacyId, ...match });
      const [q, o] = await Promise.all([count('inquiries', { status: 'new' }), count('rx_orders', { verification_status: 'pending' })]);
      if (current && !q.error && !o.error) setNewer({ questions: q.count ?? 0, orders: o.count ?? 0, after: drawnAt });
    };
    void look();
    const timer = setInterval(() => void look(), 60_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [pharmacyId, pathname, drawnAt]);

  // Any link, or closing the tab, asks before losing the changes in a form.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || link.getAttribute('target') === '_blank' || link.getAttribute('href')?.startsWith('#') || okToLeave()) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onClose = (e: BeforeUnloadEvent) => {
      if (document.querySelector('[data-dirty="true"]')) e.preventDefault();
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onClose);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onClose);
    };
  }, []);

  const current = MENU.find(({ key, page }) => pathname === sectionHref(key, home) || (page && pathname.startsWith(`${sectionHref(key, home)}/`)));
  const button = 'btn btn-sm bg-white hover:bg-[#e9ebef]';

  return (
    <DashboardFrame
      name={name}
      status={status}
      sections={MENU}
      current={current?.key}
      waiting={{ inquiries: questions, prescriptions: orders }}
      home={home}
      account={
        <div className="space-y-5">
          <div className="text-[0.9375rem]">
            <p className="text-muted">Package</p>
            <p className="font-medium">{packageName}</p>
          </div>
          <div className="text-[0.9375rem]">
            <p className="text-muted">Signed in as</p>
            <p className="font-medium [overflow-wrap:anywhere]">{person.name}</p>
            <p className="text-muted [overflow-wrap:anywhere]">{person.email}</p>
          </div>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            {live && (
              <Link href={`/site/${slug}`} className={button}>
                <ArrowSquareOut size={18} aria-hidden="true" /> View website
              </Link>
            )}
            <Link href="/pharmacies" className={button}>
              Your pharmacies
            </Link>
            <SignOutButton className={button} />
          </div>
        </div>
      }
    >
      {children}
    </DashboardFrame>
  );
}
