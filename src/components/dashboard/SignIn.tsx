'use client';

import React, { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { StoreLink as Link } from '@/components/StoreLink';
import { Field, Note, focusFirstError } from '@/components/ui';
import { pharmacistActor } from '@/lib/disclosures';

/** Stands in for real sign-in, which needs the database. It records who is working but keeps nobody out. */
export function SignIn() {
  const { isSample, storeProfile, pharmacistProfile, signIn } = useApp();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter your name.');
      return focusFirstError();
    }
    signIn(name.trim());
  };

  return (
    <section className="wrap max-w-md! py-16 sm:py-28">
      <h1 className="title">{storeProfile.storeName} dashboard</h1>
      {isSample ? (
        <>
          <p className="mt-3 text-lg text-muted">This pharmacy is made up. Anything you change stays in this browser.</p>
          <button type="button" className="btn btn-primary mt-7 w-full" onClick={() => signIn(pharmacistActor(pharmacistProfile) ?? 'Sample staff')}>
            Open the sample dashboard
          </button>
        </>
      ) : (
        <form noValidate onSubmit={submit} className="mt-7 space-y-5">
          <Field label="Your name" error={error} hint="Shown in Activity next to the changes you make.">
            {(p) => (
              <input
                {...p}
                className="input"
                autoComplete="name"
                maxLength={120}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
              />
            )}
          </Field>
          <Note tone="warn">There is no password yet, and everything stays in this browser. Don’t enter real customer details.</Note>
          <button type="submit" className="btn btn-primary w-full">
            Open the dashboard
          </button>
        </form>
      )}
      <Link href="/" className="btn btn-text mt-3 w-full">
        Back to the website
      </Link>
    </section>
  );
}
