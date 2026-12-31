import React from 'react';
import { Empty } from '@/components/ui';

/** What stands in for a list until it has loaded. */
export function ListState({ what, failed, onRetry }: { what: string; failed: boolean; onRetry: () => void }) {
  if (failed)
    return (
      <Empty
        title={`We couldn’t load the ${what}`}
        action={
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Try again
          </button>
        }
      >
        Check your connection, and that you are still signed in.
      </Empty>
    );
  return (
    <div role="status">
      <span className="sr-only">Loading the {what}</span>
      <div className="skeleton h-9 w-40" />
      <div className="skeleton mt-8 h-12" />
      <div className="skeleton mt-6 h-72" />
    </div>
  );
}
