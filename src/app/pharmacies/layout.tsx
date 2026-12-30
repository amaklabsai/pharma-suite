import { AccountHeader } from '@/components/account/AccountHeader';
import { getUser } from '@/lib/access';

export default async function PharmaciesLayout({ children }: { children: React.ReactNode }) {
  // Each page checks access itself. A layout is not drawn again on every move between pages.
  const user = await getUser();
  return (
    <>
      <AccountHeader home="/pharmacies" label="Your pharmacies" email={user?.email} className="max-w-3xl!" />
      <main id="main" className="wrap max-w-3xl! flex-1 py-12 sm:py-16">
        {children}
      </main>
    </>
  );
}
