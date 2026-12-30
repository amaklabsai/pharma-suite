import { useEffect, useState } from 'react';

/** Renders long lists a page at a time. Pass the active filters as `resetKey` to start over when they change. */
export function usePaged<T>(rows: T[], resetKey: string, size = 25) {
  const [limit, setLimit] = useState(size);
  useEffect(() => setLimit(size), [resetKey, size]);
  return { visible: rows.slice(0, limit), remaining: Math.max(0, rows.length - limit), showMore: () => setLimit((n) => n + size) };
}
