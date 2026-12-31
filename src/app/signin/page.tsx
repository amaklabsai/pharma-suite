import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EmailSignIn } from '@/components/account/EmailSignIn';
import { getUser } from '@/lib/access';
import { safeNext } from '@/lib/sign-in';
import { supabaseConfig } from '@/lib/supabase/config';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <main id="main" className="wrap max-w-md! flex-1 py-16 sm:py-28">
      {supabaseConfig ? (
        <EmailSignIn next={next} />
      ) : (
        <>
          <h1 className="title">Sign-in is not set up yet</h1>
          <p className="mt-3 text-lg text-muted">This copy of the app has no database address. Add the two values listed in .env.example: to .env.local on a computer, or to the environment variables of the hosting service. Then build it again.</p>
          <Link href="/" className="btn btn-primary mt-7">
            Back to the start
          </Link>
        </>
      )}
    </main>
  );
}
