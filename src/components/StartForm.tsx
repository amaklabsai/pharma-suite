'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field, focusFirstError } from '@/components/ui';
import { createStore } from '@/lib/data/adapter';

/** Kept free for the product's own addresses. */
const RESERVED = new Set(['www', 'app', 'admin', 'api']);

const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');

export function StartForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [address, setAddress] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; address?: string }>({});
  const slug = toSlug(address ?? name);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter the name on your signboard.';
    else if (slug.length < 3) next.address = 'Enter at least 3 English letters or numbers.';
    else if (RESERVED.has(slug)) next.address = 'Choose another address. This one is reserved.';
    if (Object.keys(next).length === 0) {
      const result = createStore(slug, name.trim());
      if (result === 'created') return router.push(`/site/${slug}/dashboard`);
      next.address =
        result === 'taken' ? `“${slug}” is already used. Choose another address.` : 'This browser would not save it. Its storage is full or blocked.';
    }
    setErrors(next);
    focusFirstError();
  };

  return (
    <main id="main" className="wrap max-w-xl! flex-1 py-14 sm:py-24">
      <h1 className="title">Set up your pharmacy</h1>
      <p className="mt-3 text-lg text-muted">Start with the name. You add the licence, pharmacist and stock next, and you can stop at any point.</p>
      <form noValidate onSubmit={submit} className="mt-8 space-y-6">
        <Field label="Pharmacy name" hint="As written on your signboard and licence" error={errors.name}>
          {(p) => (
            <input
              {...p}
              className="input"
              autoComplete="organization"
              maxLength={200}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors({});
              }}
            />
          )}
        </Field>
        <Field label="Web address" hint={slug ? `Your page will be /site/${slug}` : 'English letters and numbers'} error={errors.address}>
          {(p) => (
            <input
              {...p}
              className="input"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={50}
              value={address ?? slug}
              onChange={(e) => {
                setAddress(e.target.value);
                setErrors({});
              }}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary">
            Continue
          </button>
          <Link href="/" className="btn btn-text">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
