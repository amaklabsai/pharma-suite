'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DATA_MODES, getDataMode, setDataMode, syncDataModeToUrl, type DataMode } from '@/lib/data/data-mode';

/** Dev-only chrome for flipping between datasets. Deliberately plain; not part of the design. */
export function DevDataToggle() {
  const pathname = usePathname();
  const [mode, setMode] = useState<DataMode | null>(null);

  useEffect(() => {
    setMode(getDataMode());
    syncDataModeToUrl();
  }, [pathname]);

  if (process.env.NODE_ENV === 'production' || mode === null) return null;

  return (
    <div
      className="no-print"
      role="group"
      aria-label="Development dataset"
      style={{
        position: 'fixed',
        bottom: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
        display: 'flex',
        gap: 2,
        padding: 3,
        borderRadius: 999,
        background: '#d4d4d4',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 11,
        whiteSpace: 'nowrap',
      }}
    >
      {DATA_MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          aria-pressed={mode === m.key}
          onClick={() => {
            setDataMode(m.key);
            setMode(m.key);
          }}
          style={{
            padding: '4px 8px',
            borderRadius: 999,
            color: '#262626',
            background: mode === m.key ? '#ffffff' : 'transparent',
          }}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
