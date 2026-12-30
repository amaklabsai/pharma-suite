'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { TIER_LABELS } from '@/lib/compliance';
import { telHref } from '@/lib/labels';
import type { PackageTier } from '@/lib/types';

/** Shown to staff in the dashboard, and to visitors who follow an old link to a page this store doesn't offer. */
export function TierGate({
  tier,
  title,
  children,
  staff = false,
}: {
  tier: PackageTier;
  title: string;
  children: React.ReactNode;
  staff?: boolean;
}) {
  const { mode, setPackageTier, storeProfile } = useApp();
  const name = TIER_LABELS[tier].name;
  return (
    <section className={staff ? 'max-w-xl' : 'wrap max-w-2xl! py-20 sm:py-28'}>
      <h1 className="title">{staff ? title : `${title} isn’t available online here`}</h1>
      <p className="mt-3 text-lg text-muted">
        {staff ? children : `Call ${storeProfile.storeName} or visit the counter and we’ll help you there.`}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        {!staff && (
          <a href={telHref(storeProfile.phone)} className="btn btn-primary">
            Call {storeProfile.phone}
          </a>
        )}
        {!staff && (
          <Link href="/" className="btn btn-soft">
            Check medicine stock
          </Link>
        )}
        {mode === 'demo' && (
          <button type="button" className={staff ? 'btn btn-primary' : 'btn btn-text'} onClick={() => setPackageTier(tier)}>
            Preview the {name} package
          </button>
        )}
      </div>
      {staff && mode !== 'demo' && <p className="mt-6">This is part of the {name} package.</p>}
    </section>
  );
}
