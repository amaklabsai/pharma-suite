'use client';

import React from 'react';

export default function PharmaciesError() {
  return (
    <>
      <h1 className="title">We couldn’t load this page</h1>
      <p className="mt-3 text-lg text-muted">Check your connection and try again. Nothing you saved is lost.</p>
      <button type="button" className="btn btn-primary mt-7" onClick={() => window.location.reload()}>
        Try again
      </button>
    </>
  );
}
