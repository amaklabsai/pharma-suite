'use client';

import React, { useEffect, useState } from 'react';
import { cx } from './ui';

/** Plain ID photo (PPR 2015 Reg. 12.1). Falls back to initials when there is no photo or it fails to load. */
export function PharmacistPhoto({ name, photoUrl, className }: { name: string; photoUrl: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photoUrl]);
  const box = cx('aspect-[4/5] shrink-0 rounded-[16px] bg-[#e6e9ee]', className);

  if (photoUrl && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoUrl} alt={`${name}, registered pharmacist`} onError={() => setFailed(true)} className={cx(box, 'object-cover')} />;
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => Array.from(p)[0]?.toUpperCase())
    .join('');
  return (
    <div role="img" aria-label="No pharmacist photo yet" className={cx(box, 'flex flex-col items-center justify-center gap-1 text-muted')}>
      <span aria-hidden="true" className="text-4xl font-semibold text-ink/70">
        {initials || '–'}
      </span>
      <span aria-hidden="true" className="text-sm">
        No photo yet
      </span>
    </div>
  );
}
