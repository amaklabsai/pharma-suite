'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Field, Note, focusFirstError } from '@/components/ui';
import { NO_CONNECTION, authMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

/** Supabase sends one code a minute to an address. */
const WAIT_SECONDS = 60;

export function EmailSignIn({ next }: { next: string }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'send' | 'check' | null>(null);
  const [wait, setWait] = useState(0);
  const starting = next === '/pharmacies/new';
  const codeField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === 'code') codeField.current?.focus();
  }, [step]);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const fail = (message: string) => {
    setBusy(null);
    setError(message);
    focusFirstError();
  };

  const send = async () => {
    const address = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) return fail('Enter your email address, like name@example.com.');
    setBusy('send');
    setError('');
    try {
      // Someone who was only just invited has no account yet, so this creates one. On its own it opens nothing.
      const { error: refused } = await browserClient().auth.signInWithOtp({ email: address });
      if (refused) return fail(authMessage(refused));
    } catch {
      return fail(NO_CONNECTION);
    }
    setEmail(address);
    setCode('');
    setWait(WAIT_SECONDS);
    setBusy(null);
    setStep('code');
  };

  const verify = async () => {
    const token = code.replace(/\D/g, '');
    if (token.length < 6) return fail('Enter the whole code from the email.');
    setBusy('check');
    setError('');
    try {
      const { error: refused } = await browserClient().auth.verifyOtp({ email, token, type: 'email' });
      if (refused) return fail(authMessage(refused));
    } catch {
      return fail(NO_CONNECTION);
    }
    // A full page load, so nothing drawn before signing in is left behind.
    window.location.assign(next);
  };

  if (step === 'email') {
    return (
      <>
        <h1 className="title">{starting ? 'Start with your email' : 'Sign in'}</h1>
        <p className="mt-3 text-lg text-muted">
          {starting ? 'We email you a code to type in here. You sign in the same way next time, so there is no password to remember.' : 'For pharmacy owners and staff. We email you a code, so there is no password to remember.'}
        </p>
        <form
          key="email"
          noValidate
          className="mt-7 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Field label="Email" error={error} hint={starting ? undefined : 'Use the address you started with, or the one that was invited.'}>
            {(p) => (
              <input
                {...p}
                type="email"
                className="input"
                autoComplete="email"
                maxLength={160}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
              />
            )}
          </Field>
          <button type="submit" className="btn btn-primary w-full" disabled={busy !== null} aria-busy={busy === 'send'}>
            Email me a code
          </button>
          <p className="text-[0.9375rem] text-muted">
            We use your email to sign you in.{' '}
            <Link href="/privacy" className="link">
              Privacy policy
            </Link>
          </p>
        </form>
        <Link href="/" className="btn btn-text mt-3 w-full">
          Back to the start
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="title">Enter the code</h1>
      <p className="mt-3 text-lg text-muted" role="status">
        We sent it to <span className="font-medium text-ink [overflow-wrap:anywhere]">{email}</span>. It can take a minute. Look in spam too.
      </p>
      <form
        key="code"
        noValidate
        className="mt-7 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void verify();
        }}
      >
        <Field label="Code" error={error}>
          {(p) => (
            <input
              {...p}
              ref={codeField}
              className="input text-xl font-semibold tracking-[0.2em]"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={14}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError('');
              }}
            />
          )}
        </Field>
        <button type="submit" className="btn btn-primary w-full" disabled={busy !== null} aria-busy={busy === 'check'}>
          Sign in
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-x-3">
        <button type="button" className="btn btn-text flex-1" disabled={busy !== null || wait > 0} aria-busy={busy === 'send'} onClick={() => void send()}>
          {wait > 0 ? `Send again in ${wait}s` : 'Send another code'}
        </button>
        <button
          type="button"
          className="btn btn-text flex-1"
          disabled={busy !== null}
          onClick={() => {
            setError('');
            setStep('email');
          }}
        >
          Change the email
        </button>
      </div>
      <Note className="mt-5">Never share this code. Nobody from our side will ask you for it.</Note>
    </>
  );
}
