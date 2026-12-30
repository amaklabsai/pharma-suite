'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { usePresence } from '@/lib/use-presence';

/** Slides up only while there is something to save. */
interface Props {
  dirty: boolean;
  onDiscard: () => void;
  busy?: boolean;
  /** Why the last try was not saved. */
  problem?: string;
}

export function SaveBar({ dirty, onDiscard, busy, problem }: Props) {
  const present = usePresence(dirty, 300);
  if (!present) return null;

  return (
    <motion.div
      inert={!dirty}
      initial={{ opacity: 0, y: 32 }}
      animate={dirty ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
      className="sticky bottom-4 z-20 mt-10 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/90 py-3 pl-5 pr-3 shadow-[0_8px_32px_rgb(21_24_30/0.18)] ring-1 ring-ink/8 backdrop-blur-xl"
    >
      <p role={problem ? 'alert' : undefined} className={problem ? 'min-w-0 flex-1 basis-64 font-medium leading-snug text-bad [overflow-wrap:anywhere]' : 'font-medium'}>
        {problem || 'Unsaved changes'}
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-soft btn-sm" disabled={busy} onClick={onDiscard}>
          Discard
        </button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? 'Saving' : 'Save'}
        </button>
      </div>
    </motion.div>
  );
}
