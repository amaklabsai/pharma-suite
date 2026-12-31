'use client';

import React, { useEffect, useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { ArrowSquareOut } from '@phosphor-icons/react';
import { DashboardSkeleton } from '@/components/account/Skeletons';
import { useApp } from '@/components/AppProvider';
import { TierGate } from '@/components/TierGate';
import { TierSwitcher } from '@/components/TierSwitcher';
import { useToast } from '@/components/ui';
import { hasTier } from '@/lib/compliance';
import { Activity } from './Activity';
import { Audit } from './Audit';
import { CounterQr } from './CounterQr';
import { DashboardFrame } from './DashboardFrame';
import { Inquiries } from './Inquiries';
import { PharmacistForm } from './PharmacistForm';
import { Prescriptions } from './Prescriptions';
import { SECTIONS, okToLeave, type SectionKey } from './sections';
import { SignIn } from './SignIn';
import { Stock } from './Stock';
import { StoreForm } from './StoreForm';
import { Today } from './Today';
import { useBrowserOrders, useBrowserQuestions } from './use-browser-records';
import { useBrowserStock } from './use-browser-stock';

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
  }, [section]);

  if (!hydrated) return <DashboardSkeleton inMain />;
  if (!adminAuthenticated) return <SignIn />;

  const active = SECTIONS.find((s) => s.key === section)!;
  const waiting: Partial<Record<SectionKey, number>> = {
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
    <DashboardFrame name={storeProfile.storeName} sections={SECTIONS} current={section} waiting={waiting} account={account}>
      {/* Keyed so a half-edited form never outlives the data it was opened from. */}
      <React.Fragment key={dataVersion}>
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
      </React.Fragment>
    </DashboardFrame>
  );
}
