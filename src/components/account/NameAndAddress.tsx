'use client';

import React from 'react';
import { Field } from '@/components/ui';
import { RESERVED_SLUGS, toSlug } from '@/lib/slug';

/** The two things a pharmacy starts with. The address follows the name until someone types their own. */
export interface Naming {
  name: string;
  address: string | null;
}

export interface NamingErrors {
  name?: string;
  address?: string;
}

export const NO_NAME: Naming = { name: '', address: null };

export const slugOf = ({ name, address }: Naming) => toSlug(address ?? name);

export function namingErrors(naming: Naming): NamingErrors {
  const slug = slugOf(naming);
  const errors: NamingErrors = {};
  if (!naming.name.trim()) errors.name = 'Enter the name on the signboard.';
  if (slug.length < 3) errors.address = 'Enter at least 3 English letters or numbers.';
  else if (RESERVED_SLUGS.has(slug)) errors.address = 'Choose another address. This one is reserved.';
  return errors;
}

/** Null when the database refused for some other reason. */
export const addressTaken = (message: string, slug: string) =>
  message.includes('pharmacies_slug_key') ? `“${slug}” is already used. Choose another address, for example with your area’s name.` : null;

export function NameAndAddress({ naming, errors, onChange }: { naming: Naming; errors: NamingErrors; onChange: (next: Naming) => void }) {
  const slug = slugOf(naming);
  return (
    <>
      <Field label="Pharmacy name" hint="As written on the signboard and licence" error={errors.name}>
        {(p) => (
          <input {...p} className="input" autoComplete="off" maxLength={200} value={naming.name} onChange={(e) => onChange({ ...naming, name: e.target.value })} />
        )}
      </Field>
      <Field
        label="Web address"
        hint={slug ? `The page will be /site/${slug}. This can’t be changed later, because printed QR signs point to it.` : 'English letters and numbers. This can’t be changed later.'}
        error={errors.address}
      >
        {(p) => (
          <input
            {...p}
            className="input"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={50}
            value={naming.address ?? slug}
            onChange={(e) => onChange({ ...naming, address: e.target.value })}
          />
        )}
      </Field>
    </>
  );
}
