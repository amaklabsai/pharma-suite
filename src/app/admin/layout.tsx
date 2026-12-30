import { AccountHeader } from '@/components/account/AccountHeader';
import { getUser } from '@/lib/access';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Each page calls requireAdmin itself. A layout is not drawn again on every move between pages.
  const user = await getUser();
  return (
    <>
      <AccountHeader home="/admin" label="Admin" email={user?.email} />
      <main id="main" className="wrap flex-1 py-10 sm:py-14">
        {children}
      </main>
    </>
  );
}
