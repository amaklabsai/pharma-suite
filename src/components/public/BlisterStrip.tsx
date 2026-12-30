'use client';

import React, { useEffect, useId, useState } from 'react';

const COLUMNS = [46, 206];
const ROWS = [34, 146, 258, 370, 482];

/** The landing page's medicine strip. Press a capsule and it pops out; an empty strip refills. Decoration only. */
export function BlisterStrip({ className }: { className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [popped, setPopped] = useState<number[]>([1]);
  const total = COLUMNS.length * ROWS.length;

  useEffect(() => {
    if (popped.length < total) return;
    const timer = setTimeout(() => setPopped([]), 900);
    return () => clearTimeout(timer);
  }, [popped, total]);

  return (
    <svg viewBox="0 0 382 604" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fcfdfe" />
          <stop offset="0.32" stopColor="#dfe4eb" />
          <stop offset="0.5" stopColor="#f7f8fa" />
          <stop offset="0.74" stopColor="#d5dbe4" />
          <stop offset="1" stopColor="#f1f3f6" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d86f2" />
          <stop offset="0.4" stopColor="#1f5fe0" />
          <stop offset="1" stopColor="#0c3a9a" />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#f4f6f9" />
          <stop offset="1" stopColor="#cdd4df" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#97a1b1" />
          <stop offset="1" stopColor="#d3d9e2" />
        </linearGradient>
      </defs>

      <rect x="1" y="1" width="380" height="602" rx="26" fill={`url(#${id}f)`} />
      <rect x="1.5" y="1.5" width="379" height="601" rx="25.5" fill="none" stroke="#fff" strokeOpacity="0.8" />
      <rect x="20" y="30" width="5" height="544" rx="2.5" fill="#cf1f2b" />
      {ROWS.slice(1).map((y) => (
        <path key={y} d={`M38 ${y - 12} H362`} stroke="#aab3c0" strokeWidth="1.5" strokeDasharray="1 8" strokeLinecap="round" />
      ))}

      {ROWS.flatMap((y, r) =>
        COLUMNS.map((x, c) => {
          const i = r * COLUMNS.length + c;
          const out = popped.includes(i);
          return (
            <g
              key={i}
              className={out ? undefined : 'capsule'}
              data-out={out}
              onClick={() => setPopped((p) => (p.includes(i) ? p : [...p, i]))}
            >
              <rect x={x} y={y} width="142" height="88" rx="44" fill={`url(#${id}h)`} />
              <path
                d={`M${x + 22} ${y + 58} l16 -15 l13 14 l20 -17 l18 16 l15 -13 l17 15 a28 28 0 0 1 -22 14 H${x + 44} a28 28 0 0 1 -22 -14Z`}
                fill="#f3f5f8"
              />
              <g className="capsule-body">
                <rect x={x} y={y} width="142" height="88" rx="44" fill="#eef1f5" stroke="#c3cad5" />
                <path d={`M${x + 71} ${y + 14} H${x + 43} a30 30 0 0 0 0 60 H${x + 71}Z`} fill={`url(#${id}b)`} />
                <path d={`M${x + 71} ${y + 14} H${x + 99} a30 30 0 0 1 0 60 H${x + 71}Z`} fill={`url(#${id}w)`} />
                <rect x={x + 36} y={y + 23} width="70" height="8" rx="4" fill="#fff" opacity="0.5" />
              </g>
            </g>
          );
        })
      )}
    </svg>
  );
}
