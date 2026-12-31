'use client';

import React from 'react';

export default function SiteError() {
  return (
    <main id="main" className="wrap max-w-2xl! flex-1 py-20 sm:py-28">
      <h1 className="title">We couldn’t load this page</h1>
      <p className="mt-3 text-lg text-muted">Check your connection and try again.</p>
      <button type="button" className="btn btn-primary mt-7" onClick={() => window.location.reload()}>
        Try again
      </button>
    </main>
  );
}
