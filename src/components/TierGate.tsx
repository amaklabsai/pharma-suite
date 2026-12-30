'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { useApp } from './AppProvider';
import { TIER_LABELS, hasTier } from '@/lib/compliance';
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
  const { isSample, packageTier, setPackageTier, storeProfile } = useApp();
  const name = TIER_LABELS[tier].name;
  const locked = !hasTier(packageTier, tier);
  return (
    <section className={staff ? 'max-w-xl' : 'wrap max-w-2xl! py-20 sm:py-28'}>
      <h1 className="title">{staff ? title : `${title} isn’t available online here`}</h1>
      <p className="mt-3 text-lg text-muted">
        {staff ? children : `${storeProfile.phone ? `Call ${storeProfile.storeName} or visit` : `Visit ${storeProfile.storeName} at`} the counter and we’ll help you there.`}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        {!staff && storeProfile.phone && (
          <a href={telHref(storeProfile.phone)} className="btn btn-primary">
            Call {storeProfile.phone}
          </a>
        )}
        {!staff && (
          <Link href="/" className="btn btn-soft">
            Check medicine stock
          </Link>
        )}
        {locked && (staff || isSample) && (
          <button type="button" className={staff ? 'btn btn-primary' : 'btn btn-text'} onClick={() => setPackageTier(tier)}>
            Preview the {name} package
          </button>
        )}
      </div>
    </section>
  );
}
