'use client';

import { LoadError } from '@/components/account/LoadError';

/** The menu itself could not be read. A problem inside one page is caught beside it. */
export default function DashboardError() {
  return (
    <main id="main" className="wrap max-w-3xl! flex-1 py-12 sm:py-16">
      <LoadError />
    </main>
  );
}
