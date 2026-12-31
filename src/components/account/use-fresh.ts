import { useCallback, useEffect, useRef, useState } from 'react';

/** Reads a list now, again every minute, and when the person comes back to the tab. A read resolves to null when it failed. */
export function useFresh<T>(read: () => Promise<T | null>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const turn = useRef(0);

  const load = useCallback(async () => {
    // An older answer must not cover a newer one.
    const mine = ++turn.current;
    const next = await read().catch(() => null);
    if (mine !== turn.current) return;
    if (next) setData(next);
    setFailed(!next);
  }, [read]);

  useEffect(() => {
    void load();
    const again = () => document.visibilityState === 'visible' && void load();
    const timer = setInterval(again, 60_000);
    document.addEventListener('visibilitychange', again);
    return () => {
      turn.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', again);
    };
  }, [load]);

  return { data, failed, load };
}
