import type { Membership } from './access';

/** Why this person can only read the details, or undefined when they can edit. The database enforces the same. */
export function whyLocked({ role, pharmacy }: Membership): string | undefined {
  if (role !== 'owner') return 'Only an owner can change these details.';
  return pharmacy.lapsed ? 'The plan has ended, so nothing can be changed until it is renewed.' : undefined;
}
