/** Records are kept for years, so only the newest finished ones load. */
export const OPEN_SHOWN = 1000;
export const CLOSED_SHOWN = 500;

export const STALE = 'We couldn’t check for anything new, so this list may be out of date. Check your connection.';

export const shownNotice = (open: number, closed: number) =>
  open === OPEN_SHOWN || closed === CLOSED_SHOWN ? `Only the newest ${OPEN_SHOWN} waiting and ${CLOSED_SHOWN} finished are shown. Older ones are still kept.` : undefined;
