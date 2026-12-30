'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { Field, Note } from '@/components/ui';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export function SignIn() {
  const { storeProfile, pharmacistProfile, setAdminDemoSession } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const live = isSupabaseConfigured();

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setError('');
    setBusy(true);
    const { data, error: failed } = await supabase.auth.signInWithPassword({ email, password }).catch(() => ({
      data: { user: null },
      error: { message: 'We could not reach the server. Check your connection and try again.' },
    }));
    setBusy(false);
    if (failed) return setError(failed.message);
    setAdminDemoSession(true, data.user?.email ?? email);
  };

  return (
    <section className="wrap max-w-md! py-16 sm:py-28">
      <h1 className="title">{storeProfile.storeName} dashboard</h1>
      {live ? (
        <form onSubmit={signIn} className="mt-7 space-y-5">
          <Field label="Email">
            {(p) => <input {...p} type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Field label="Password">
            {(p) => (
              <input {...p} type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
          </Field>
          {error && (
            <Note tone="bad" role="alert">
              {error}
            </Note>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <>
          <p className="mt-3 text-lg text-muted">This is a demo with sample data. Anything you change stays in this browser.</p>
          <button
            type="button"
            className="btn btn-primary mt-7 w-full"
            onClick={() => setAdminDemoSession(true, `${pharmacistProfile.fullName} (${pharmacistProfile.registrationNumber})`)}
          >
            Open the demo dashboard
          </button>
        </>
      )}
      <Link href="/" className="btn btn-text mt-3 w-full">
        Back to the website
      </Link>
    </section>
  );
}
