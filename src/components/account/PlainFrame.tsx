import { getUser } from '@/lib/access';
import { AccountHeader } from './AccountHeader';

/** Around the pages that belong to no single pharmacy. */
export async function PlainFrame({ children }: { children: React.ReactNode }) {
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
