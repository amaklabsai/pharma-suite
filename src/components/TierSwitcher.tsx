'use client';

import React from 'react';
import { useApp } from './AppProvider';
import { Segmented } from './ui';
import type { PackageTier } from '@/lib/types';

/** Demo only: previews the three packages during a client walkthrough. */
export function TierSwitcher({ className }: { className?: string }) {
  const { mode, packageTier, setPackageTier } = useApp();
  if (mode !== 'demo') return null;
  return (
    <div className={className}>
      <p className="mb-2 text-[0.9375rem] text-muted">Demo: preview a package</p>
      <Segmented<PackageTier>
        label="Package preview"
        value={packageTier}
        onChange={setPackageTier}
        options={[
          { value: 'starter', label: 'Starter' },
          { value: 'growth', label: 'Growth' },
          { value: 'pro', label: 'Pro' },
        ]}
        className="ring-1 ring-line"
      />
    </div>
  );
}
