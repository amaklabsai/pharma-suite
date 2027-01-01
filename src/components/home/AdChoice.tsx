'use client';

import React, { useEffect, useState } from 'react';
import { getAnswer, saveAnswer, stopMeta } from '@/lib/ad-measure';

/** On the privacy page: what this browser answered, and a way to take it back. */
export function AdChoice() {
  const [answer, setAnswer] = useState<ReturnType<typeof getAnswer>>(null);
  useEffect(() => setAnswer(getAnswer()), []);

  const stop = () => {
    saveAnswer('no');
    stopMeta();
    setAnswer('no');
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-panel bg-tint p-5">
      <p role="status" className="min-w-0 flex-1 basis-64 font-medium">
        {answer === 'yes' ? 'In this browser you said yes.' : answer === 'no' ? 'In this browser you said no. Nothing is sent to Meta.' : 'Nothing is sent to Meta from this browser.'}
      </p>
      {answer === 'yes' && (
        <button type="button" className="btn bg-white text-ink hover:bg-[#e9ebef]" onClick={stop}>
          Change to no
        </button>
      )}
    </div>
  );
}
