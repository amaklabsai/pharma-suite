'use client';

import React from 'react';
import { useApp } from './AppProvider';
import { Segmented } from './ui';
import type { PackageTier } from '@/lib/types';

/** Previews the three packages until billing decides which one a pharmacy has. */
export function TierSwitcher({ className }: { className?: string }) {
  const { packageTier, setPackageTier } = useApp();
  return (
    <div className={className}>
      <p className="mb-2 text-[0.9375rem] text-muted">Preview a package</p>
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
