import { useEffect, useState } from 'react';

/**
 * Keeps something mounted for `ms` after it closes, so it can animate out.
 * A timer rather than AnimatePresence: that waits for animation frames, so in a slow or
 * throttled tab an invisible dialog could stay open over the page.
 */
export function usePresence(open: boolean, ms: number): boolean {
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setPresent(false), ms);
    return () => clearTimeout(timer);
  }, [open, ms]);

  return open || present;
}
