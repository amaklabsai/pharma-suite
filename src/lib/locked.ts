import type { Membership } from './access';

const ENDED = 'The plan has ended, so nothing can be changed until it is renewed or moved to Starter, which is free.';

/** Why this person can only read the details, or undefined when they can edit. The database enforces the same. */
export function whyLocked({ role, pharmacy }: Membership): string | undefined {
  if (role !== 'owner') return 'Only an owner can change these details.';
  return pharmacy.lapsed ? ENDED : undefined;
}

/** Staff keep the stock list too, so only an ended plan locks it. */
export const whyStockLocked = ({ pharmacy }: Membership) => (pharmacy.lapsed ? ENDED : undefined);
