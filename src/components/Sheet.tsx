'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useDragControls, useReducedMotion, type PanInfo } from 'framer-motion';
import { X } from '@phosphor-icons/react';
import { usePresence } from '@/lib/use-presence';

/** Apple's scroll-deceleration projection: where the flick would come to rest. */
const project = (velocity: number, rate = 0.998) => ((velocity / 1000) * rate) / (1 - rate);

/**
 * Side panel on wide screens, draggable bottom sheet on phones.
 * Built on <dialog>, so focus trapping, Escape and the inert page come from the browser.
 */
export function Sheet({
  open,
  onClose,
  title,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const reduced = useReducedMotion();
  const [narrow, setNarrow] = useState(false);
  const titleId = useId();
  const present = usePresence(open, 320);

  // Callers clear their data as they close, so keep the last content on screen while it slides away.
  const [shown, setShown] = useState({ title, footer, children });
  if (open && (shown.title !== title || shown.footer !== footer || shown.children !== children)) {
    setShown({ title, footer, children });
  }

  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const sync = () => setNarrow(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!present && dialog.current?.open) dialog.current.close();
  }, [open, present]);

  const away = reduced ? { opacity: 0 } : narrow ? { y: '100%' } : { x: '100%' };
  const home = reduced ? { opacity: 1 } : { x: 0, y: 0 };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const height = panel.current?.offsetHeight ?? 1;
    if (info.offset.y + project(info.velocity.y) > height / 2) onClose();
  };

  return (
    <dialog
      ref={dialog}
      className="sheet no-print"
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Dismissing a file picker inside the sheet sends the same event.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        // The event can arrive late, after the sheet has been opened again.
        if (open && !dialog.current?.open) onClose();
      }}
    >
      {present && (
        <motion.div
          key="scrim"
          aria-hidden="true"
          onClick={onClose}
          className="absolute inset-0 bg-ink/35"
          initial={{ opacity: 0 }}
          animate={{ opacity: open ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
      )}
      {present && (
        <motion.div
          key="panel"
          ref={panel}
          initial={away}
          animate={open ? home : away}
          transition={{ type: 'spring', bounce: 0, duration: open ? 0.38 : 0.3 }}
          drag={narrow && !reduced ? 'y' : false}
          dragControls={drag}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.06, bottom: 1 }}
          onDragEnd={onDragEnd}
          className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[24px] bg-white shadow-[0_-8px_48px_rgb(21_24_30/0.2)] sm:inset-y-3 sm:left-auto sm:right-3 sm:max-h-none sm:w-[min(480px,calc(100vw-24px))] sm:rounded-[24px]"
        >
          <div
            onPointerDown={(e) => {
              if (narrow && !(e.target as HTMLElement).closest('button')) drag.start(e);
            }}
            className="shrink-0 touch-none sm:touch-auto"
          >
            <div aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#cfd3d9] sm:hidden" />
            <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-4 sm:pt-6">
              <h2 id={titleId} className="heading min-w-0 pt-2 [overflow-wrap:anywhere]">
                {shown.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="btn -mr-2 size-11 shrink-0 bg-tint p-0! hover:bg-[#e9ebef]"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">{shown.children}</div>
          {shown.footer && (
            <div className="shrink-0 border-t border-line px-6 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">{shown.footer}</div>
          )}
        </motion.div>
      )}
    </dialog>
  );
}
