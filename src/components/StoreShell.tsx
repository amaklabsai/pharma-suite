'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AppProvider, useApp, type LivePharmacy } from './AppProvider';
import { StoreLink } from './StoreLink';
import { PublicFooter } from './public/PublicFooter';
import { PublicHeader } from './public/PublicHeader';

/** `own`: opened at the pharmacy's own short address. */
export function StoreShell({ slug, own, live, children }: { slug: string; own: boolean; live: LivePharmacy | null; children: React.ReactNode }) {
  return (
    <AppProvider key={slug} slug={slug} own={own} live={live}>
      <Frame>{children}</Frame>
    </AppProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { hydrated, live, found, isSample, missing, saveFailed, path } = useApp();

  if (hydrated && !found) {
    return (
      <main id="main" className="wrap max-w-2xl! flex-1 py-20 sm:py-28">
        <h1 className="title">There is no pharmacy page at this address</h1>
        <p className="mt-3 text-lg text-muted">Check the spelling. The pharmacy may not have published its page yet, or may have taken it down.</p>
        <Link href="/" className="btn btn-primary mt-7">
          Go to the home page
        </Link>
      </main>
    );
  }
  // The sample and live pages come with their details. A pharmacy kept in this browser waits for its own, so blanks never flash up as facts.
  if (!hydrated && !isSample && !live) {
    return (
      <main id="main" className="wrap flex-1 pt-24" aria-busy="true">
        <div className="skeleton h-10 w-2/3" />
        <div className="skeleton mt-6 h-5 w-1/2" />
      </main>
    );
  }

  const isPublic = !pathname.startsWith(path('/dashboard')) && !pathname.startsWith(path('/print'));
  return (
    <>
      {saveFailed && (
        <p role="alert" className="no-print sticky top-0 z-50 bg-bad px-5 py-2.5 text-center font-medium leading-snug text-white">
          Your last change was not saved. This browser’s storage is full or blocked.
        </p>
      )}
      {isPublic && isSample && (
        <p className="no-print bg-ink px-5 py-2.5 text-center leading-snug text-white">Sample pharmacy. Its name, licence numbers and prices are made up.</p>
      )}
      {isPublic && !isSample && missing.length > 0 && (
        <section aria-label="Draft page" className="no-print bg-warn-soft py-3.5 leading-snug">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <p className="min-w-0 flex-1 basis-72">
              <span className="font-semibold">Draft page. Still missing:</span> {missing.map((g) => g.label).join(', ')}.
            </p>
            <StoreLink href="/dashboard" className="link">
              Add them
            </StoreLink>
          </div>
        </section>
      )}
      <PublicHeader />
      <main id="main" className="w-full flex-1">
        {children}
      </main>
      <PublicFooter />
    </>
  );
}
