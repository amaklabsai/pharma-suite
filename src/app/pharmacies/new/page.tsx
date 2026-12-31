import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StartPharmacy } from '@/components/account/StartPharmacy';
import { getInvitedTo, getMemberships, requireUser } from '@/lib/access';

export const metadata: Metadata = { title: 'Set up your pharmacy' };

export default async function NewPharmacyPage() {
  const user = await requireUser('/pharmacies/new');
  const [memberships, invitedTo] = await Promise.all([getMemberships(), getInvitedTo()]);
  // Someone invited joins that pharmacy first, so they don't start it a second time.
  if (memberships.length === 0 && invitedTo.length > 0) redirect('/pharmacies');

  return (
    <div className="max-w-md">
      <h1 className="title">{memberships.length > 0 ? 'Add another pharmacy' : 'Set up your pharmacy'}</h1>
      <p className="mt-3 text-lg text-muted">Starter is free. Next you add the licence, the pharmacist and your stock. Customers see none of it until the page goes live.</p>
      <StartPharmacy knownName={memberships[0]?.name} />
      {memberships.length > 0 ? (
        <Link href="/pharmacies" className="btn btn-text mt-3 w-full">
          Cancel
        </Link>
      ) : (
        <p className="mt-10 border-t border-line pt-6 text-muted [overflow-wrap:anywhere]">
          <span className="font-semibold text-ink">Is your pharmacy already here?</span> Ask its owner to invite {user.email}, then open this page again.
        </p>
      )}
    </div>
  );
}
