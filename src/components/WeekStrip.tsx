import React, { useId } from 'react';

/**
 * The weekly stock refresh drawn as a medicine strip: seven capsules, one pressed out
 * for every day since the list was last updated. An empty strip means a refresh is due.
 */
export function WeekStrip({ daysAgo, className }: { daysAgo: number; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const used = Math.min(7, Math.max(0, daysAgo));
  return (
    <svg
      viewBox="0 0 448 172"
      role="img"
      aria-label={`${7 - used} of 7 days left before the stock list is due for its weekly update`}
      className={className}
    >
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbfcfd" />
          <stop offset="0.45" stopColor="#e6e9ee" />
          <stop offset="0.6" stopColor="#f5f6f8" />
          <stop offset="1" stopColor="#d9dde4" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1">
          <stop offset="0" stopColor="#3c76ea" />
          <stop offset="0.35" stopColor="#1f5fe0" />
          <stop offset="1" stopColor="#0f43ad" />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfe4ec" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b3bac6" />
          <stop offset="1" stopColor="#dfe3e9" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="446" height="170" rx="20" fill={`url(#${id}f)`} stroke="#d3d8df" />
      <rect x="20" y="24" width="4" height="124" rx="2" fill="#cf1f2b" />
      {Array.from({ length: 7 }, (_, i) => {
        const x = 48 + i * 55;
        return i < used ? (
          <g key={i}>
            <rect x={x} y="32" width="42" height="108" rx="21" fill={`url(#${id}h)`} />
            <path d={`M${x + 5} 118 L${x + 13} 104 L${x + 20} 115 L${x + 29} 101 L${x + 37} 116 A21 21 0 0 1 ${x + 5} 118Z`} fill="#f7f8fa" />
          </g>
        ) : (
          <g key={i}>
            <rect x={x} y="32" width="42" height="108" rx="21" fill="#fff" stroke="#cbd1da" />
            <path d={`M${x + 5} 86 V53 a16 16 0 0 1 32 0 V86Z`} fill={`url(#${id}b)`} />
            <path d={`M${x + 5} 86 V119 a16 16 0 0 0 32 0 V86Z`} fill={`url(#${id}w)`} stroke="#cbd1da" strokeWidth="0.75" />
            <rect x={x + 11} y="48" width="5" height="68" rx="2.5" fill="#fff" opacity="0.4" />
          </g>
        );
      })}
    </svg>
  );
}
