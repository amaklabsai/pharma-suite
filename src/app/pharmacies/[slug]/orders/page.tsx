import type { Metadata } from 'next';
import { NoAccess } from '@/components/account/NoAccess';
import { PharmacyOrders } from '@/components/account/PharmacyOrders';
import { PharmacyShell } from '@/components/account/PharmacyShell';
import { NO_PHARMACIST, type OrderStore } from '@/components/dashboard/record-stores';
import type { Membership } from '@/lib/access';
import type { PharmacistDetails } from '@/lib/details';
import { pharmacistActor } from '@/lib/disclosures';
import { getDetails, openPharmacy } from '@/lib/pharmacy';
import { indianDate } from '@/lib/plan-dates';

export const metadata: Metadata = { title: 'Orders' };

/** The database asks for the same before it accepts an approval. */
function findSigner({ isPharmacist, role }: Membership, p: PharmacistDetails): OrderStore['signer'] {
  const name = pharmacistActor(p);
  if (!name) return { problem: NO_PHARMACIST };
  if (!isPharmacist)
    return {
      problem: `Only the registered pharmacist can approve an order, from their own login. ${
        role === 'owner' ? 'On the Overview page you can mark who that is.' : 'An owner marks who that is on the Overview page.'
      }`,
    };
  if (p.registrationValidUpto && p.registrationValidUpto < indianDate())
    return { problem: 'The pharmacist’s registration has expired. Update it on the Pharmacist page before approving orders.' };
  return { name };
}

export default async function OrdersPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, membership } = await openPharmacy(slug, '/orders');
  if (!membership) return <NoAccess email={user.email} />;

  const { pharmacy } = membership;
  const { store, pharmacist } = await getDetails(pharmacy.id);
  return (
    <PharmacyShell pharmacy={pharmacy}>
      <PharmacyOrders
        pharmacyId={pharmacy.id}
        slug={pharmacy.slug}
        district={store.revenueDistrict}
        rxEmail={store.registeredRxEmail}
        signer={findSigner(membership, pharmacist)}
      />
    </PharmacyShell>
  );
}
