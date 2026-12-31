'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/** A line across the top while the next page is on its way. Pages that open at once never show it. */
export function NavProgress() {
  const pathname = usePathname();
  const [from, setFrom] = useState<string | null>(null);
  // Arriving anywhere else ends the wait, wherever the link pointed.
  const waiting = from === pathname;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      if (link.origin === window.location.origin && link.pathname !== window.location.pathname) setFrom(window.location.pathname);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (!waiting) return setFrom(null);
    // The person may have stopped it, or been sent back to the same page.
    const timer = setTimeout(() => setFrom(null), 15_000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (!waiting) return null;
  return (
    <div role="status" className="nav-progress no-print">
      <span className="sr-only">Loading</span>
    </div>
  );
}
