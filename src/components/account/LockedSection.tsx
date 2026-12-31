'use client';

import React from 'react';
import { SECTIONS, type SectionKey } from '@/components/dashboard/sections';
import { askHref } from '@/lib/business';
import { TIER_LABELS } from '@/lib/compliance';

/** Stands in for a section that this pharmacy's package doesn't include. */
export function LockedSection({ section, storeName }: { section: SectionKey; storeName: string }) {
  const { label, tier, gate } = SECTIONS.find((s) => s.key === section)!;
  const { name } = TIER_LABELS[tier!];
  const ask = askHref(`Hello, I would like the ${name} plan for ${storeName}.`);
  return (
    <section className="max-w-xl">
      <h1 className="title">{label}</h1>
      <p className="mt-3 text-lg text-muted">{gate}</p>
      <p className="mt-3 text-lg text-muted">It is part of the {name} package.</p>
      {ask && (
        <a href={ask} target="_blank" rel="noreferrer" className="btn btn-primary mt-7">
          Ask about {name}
        </a>
      )}
    </section>
  );
}
