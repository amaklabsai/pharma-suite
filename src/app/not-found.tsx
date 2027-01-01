import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main id="main" className="wrap max-w-2xl! flex-1 py-20 sm:py-28">
      <h1 className="title">There is no page at this address</h1>
      <p className="mt-3 text-lg text-muted">Check the spelling, or start again from the home page.</p>
      <Link href="/" className="btn btn-primary mt-7">
        Go to the home page
      </Link>
    </main>
  );
}
