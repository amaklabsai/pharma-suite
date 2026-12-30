import Link from 'next/link';
import { SignOutButton } from '@/components/account/SignOutButton';
import { getUser } from '@/lib/access';

export default async function PharmaciesLayout({ children }: { children: React.ReactNode }) {
  // Each page checks access itself. A layout is not drawn again on every move between pages.
  const user = await getUser();
  return (
    <>
      <header className="border-b border-line">
        <div className="wrap max-w-3xl! flex min-h-16 items-center gap-4">
          <Link href="/pharmacies" className="mr-auto shrink-0 py-3 font-semibold">
            Your pharmacies
          </Link>
          {user && (
            <>
              <span className="hidden min-w-0 truncate text-muted sm:block">{user.email}</span>
              <SignOutButton />
            </>
          )}
        </div>
      </header>
      <main id="main" className="wrap max-w-3xl! flex-1 py-12 sm:py-16">
        {children}
      </main>
    </>
  );
}
