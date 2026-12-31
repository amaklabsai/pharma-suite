'use client';

import React, { useEffect, useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import {
  ArrowSquareOut,
  ChatCircleText,
  ClockCounterClockwise,
  House,
  IdentificationCard,
  Pill,
  Prescription,
  QrCode,
  SealCheck,
  Storefront,
  type Icon,
} from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { TierGate } from '@/components/TierGate';
import { TierSwitcher } from '@/components/TierSwitcher';
import { cx, useToast } from '@/components/ui';
import { hasTier } from '@/lib/compliance';
import type { PackageTier } from '@/lib/types';
import { Activity } from './Activity';
import { Audit } from './Audit';
import { CounterQr } from './CounterQr';
import { Inquiries } from './Inquiries';
import { PharmacistForm } from './PharmacistForm';
import { Prescriptions } from './Prescriptions';
import { SignIn } from './SignIn';
import { Stock } from './Stock';
import { StoreForm } from './StoreForm';
import { Today } from './Today';
import { useBrowserOrders, useBrowserQuestions } from './use-browser-records';
import { useBrowserStock } from './use-browser-stock';

export type SectionKey = 'today' | 'stock' | 'prescriptions' | 'inquiries' | 'store' | 'pharmacist' | 'qr' | 'audit' | 'activity';

const SECTIONS: { key: SectionKey; label: string; icon: Icon; tier?: PackageTier; gate?: string }[] = [
  { key: 'today', label: 'Today', icon: House },
  { key: 'stock', label: 'Stock', icon: Pill },
  {
    key: 'prescriptions',
    label: 'Prescriptions',
    icon: Prescription,
    tier: 'pro',
    gate: 'Take home delivery orders with a prescription, and check each one before it leaves the store.',
  },
  {
    key: 'inquiries',
    label: 'Questions',
    icon: ChatCircleText,
    tier: 'growth',
    gate: 'Let customers ask about a medicine or complain online, with consent recorded for you.',
  },
  { key: 'store', label: 'Store and licence', icon: Storefront },
  { key: 'pharmacist', label: 'Pharmacist', icon: IdentificationCard },
  { key: 'qr', label: 'Counter QR', icon: QrCode },
  {
    key: 'audit',
    label: 'Yearly audit',
    icon: SealCheck,
    tier: 'pro',
    gate: 'Sign the yearly check for unfair design practices and publish the certificate.',
  },
  { key: 'activity', label: 'Activity', icon: ClockCounterClockwise },
];

/** Forms mark themselves with data-dirty; leaving one asks first. */
export const okToLeave = () => !document.querySelector('[data-dirty="true"]') || window.confirm('Leave without saving your changes?');

export function Dashboard() {
  const {
    hydrated,
    dataVersion,
    isSample,
    packageTier,
    storeProfile,
    pharmacistProfile,
    updateStoreProfile,
    updatePharmacistProfile,
    adminAuthenticated,
    adminActor,
    inquiries,
    rxOrders,
    signOut,
    resetDemoData,
  } = useApp();
  const stock = useBrowserStock();
  const questions = useBrowserQuestions();
  const orders = useBrowserOrders();
  const toast = useToast();
  const [section, setSection] = useState<SectionKey>('today');

  useEffect(() => {
    const sync = () => {
      const key = window.location.hash.slice(1);
      setSection(SECTIONS.some((s) => s.key === key) ? (key as SectionKey) : 'today');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('[data-active-tab="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [section]);

  if (!hydrated) {
    return (
      <div className="wrap max-w-md! pt-24" aria-hidden="true">
        <div className="skeleton h-9 w-2/3" />
        <div className="skeleton mt-6 h-12" />
      </div>
    );
  }
  if (!adminAuthenticated) return <SignIn />;

  const active = SECTIONS.find((s) => s.key === section)!;
  const counts: Partial<Record<SectionKey, number>> = {
    prescriptions: hasTier(packageTier, 'pro') ? rxOrders.filter((o) => o.verificationStatus === 'pending').length : 0,
    inquiries: hasTier(packageTier, 'growth') ? inquiries.filter((i) => i.status === 'new').length : 0,
  };

  const account = (
    <div className="space-y-5">
      <TierSwitcher />
      <div className="text-[0.9375rem]">
        <p className="text-muted">Signed in as</p>
        <p className="font-medium [overflow-wrap:anywhere]">{adminActor}</p>
      </div>
      <div className="flex flex-wrap gap-2 lg:flex-col">
        <Link href="/" className="btn btn-sm bg-white hover:bg-[#e9ebef]">
          <ArrowSquareOut size={18} aria-hidden="true" /> View website
        </Link>
        {isSample && (
          <button
            type="button"
            className="btn btn-sm bg-white hover:bg-[#e9ebef]"
            onClick={() => {
              if (!window.confirm('Replace everything here with the original sample data?')) return;
              resetDemoData();
              toast('Sample data restored');
            }}
          >
            Reset sample data
          </button>
        )}
        <button type="button" className="btn btn-sm bg-white hover:bg-[#e9ebef]" onClick={() => okToLeave() && signOut()}>
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <div className="bar no-print max-lg:sticky max-lg:top-0 max-lg:z-30 lg:min-h-dvh lg:bg-tint lg:backdrop-filter-none lg:after:hidden">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-7">
          <p className="truncate px-5 pt-4 text-[1.1875rem] font-bold tracking-[-0.015em] lg:px-3 lg:pt-0">{storeProfile.storeName}</p>
          <nav aria-label="Dashboard" className="scroll-x px-3 py-2 lg:mt-5 lg:px-0 lg:py-0">
            <ul className="flex gap-1 lg:flex-col">
              {SECTIONS.map(({ key, label, icon: Glyph }) => {
                const current = key === section;
                return (
                  <li key={key} data-active-tab={current}>
                    <a
                      href={`#${key}`}
                      aria-current={current ? 'page' : undefined}
                      onClick={(e) => !current && !okToLeave() && e.preventDefault()}
                      className={cx(
                        'flex min-h-11 items-center gap-3 whitespace-nowrap rounded-[11px] px-3 pt-[3px] font-medium transition-colors',
                        current ? 'bg-ink text-white' : 'text-ink hover:bg-ink/6'
                      )}
                    >
                      <Glyph size={20} weight={current ? 'fill' : 'regular'} aria-hidden="true" className="shrink-0" />
                      {label}
                      {(counts[key] ?? 0) > 0 && (
                        <span className={cx('ml-auto min-w-6 rounded-full px-1.5 text-center text-sm font-semibold leading-6', current ? 'bg-white/20' : 'bg-blue text-white')}>
                          {counts[key]}
                          <span className="sr-only"> waiting</span>
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-auto hidden px-3 pt-8 lg:block">{account}</div>
        </div>
      </div>

      {/* Keyed so a half-edited form never outlives the data it was opened from. */}
      <div key={dataVersion} className="min-w-0 px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pt-10">
        <div className="mx-auto max-w-[1040px]">
          {active.tier && !hasTier(packageTier, active.tier) ? (
            <TierGate staff tier={active.tier} title={active.label}>
              {active.gate}
            </TierGate>
          ) : (
            <>
              {section === 'today' && <Today />}
              {section === 'stock' && <Stock store={stock} />}
              {section === 'prescriptions' && <Prescriptions store={orders} />}
              {section === 'inquiries' && <Inquiries store={questions} />}
              {section === 'store' && (
                <StoreForm
                  askWebsite
                  saved={storeProfile}
                  onSave={async (changes) => {
                    updateStoreProfile(changes, 'Updated store and licence details.');
                    return null;
                  }}
                />
              )}
              {section === 'pharmacist' && (
                <PharmacistForm
                  saved={pharmacistProfile}
                  onSave={async (changes) => {
                    updatePharmacistProfile(changes);
                    return null;
                  }}
                />
              )}
              {section === 'qr' && <CounterQr />}
              {section === 'audit' && <Audit />}
              {section === 'activity' && <Activity />}
            </>
          )}
        </div>
        <div className="mx-auto mt-16 max-w-[1040px] rounded-panel bg-tint p-5 lg:hidden">{account}</div>
      </div>
    </div>
  );
}
