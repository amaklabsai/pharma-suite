'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MedicineTerms } from '@/components/MedicineTerms';
import { Sheet } from '@/components/Sheet';
import { Check, Note, useToast } from '@/components/ui';
import { formatDateIN } from '@/lib/compliance';
import { TERMS_VERSION } from '@/lib/medicine-terms';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

interface Props {
  pharmacyId: string;
  owner: boolean;
  /** The licence holder and address are given. The register of sub-licences needs them. */
  ready: boolean;
  storeHref: string;
}

/** Shown until the owner has accepted the terms. Nothing is suggested before that. */
export function SuggestionTerms({ pharmacyId, owner, ready, storeHref }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [refreshing, startRefresh] = useTransition();
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [missed, setMissed] = useState(false);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const busy = working || refreshing;

  const accept = async () => {
    setMissed(!agreed);
    if (!agreed || busy) return;
    setWorking(true);
    setProblem('');
    const { error } = await browserClient().rpc('accept_medicine_terms', { p_pharmacy: pharmacyId, p_version: TERMS_VERSION });
    setWorking(false);
    if (error) return setProblem(databaseMessage(error));
    setOpen(false);
    toast('Medicine suggestions are on');
    startRefresh(() => router.refresh());
  };

  return (
    <section className="mt-6 rounded-panel bg-tint p-6">
      <h2 className="heading">Fill in medicines faster</h2>
      <p className="mt-1.5 max-w-[60ch] text-muted">
        Type a brand name and choose it from a list of medicines sold in India. We fill in the salt, company, form and strength.{' '}
        {!owner
          ? 'Ask the owner to accept the terms on this page to turn it on.'
          : ready
            ? 'Accept the terms to turn it on.'
            : 'To turn it on, first add your licence holder and licensed address.'}
      </p>
      {owner &&
        (ready ? (
          <button type="button" className="btn btn-primary mt-5" disabled={refreshing} aria-busy={refreshing} onClick={() => setOpen(true)}>
            Read the terms
          </button>
        ) : (
          <Link href={storeHref} className="btn btn-primary mt-5">
            Add the details
          </Link>
        ))}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Terms for medicine suggestions"
        footer={
          <>
            {problem && (
              <Note tone="bad" role="alert" className="mb-3">
                {problem}
              </Note>
            )}
            <Check
              checked={agreed}
              onChange={(v) => {
                setAgreed(v);
                setMissed(false);
              }}
              error={missed ? 'Tick this to accept.' : undefined}
              className="mb-3"
            >
              I accept these terms for this pharmacy
            </Check>
            <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => void accept()}>
              Accept and turn on
            </button>
          </>
        }
      >
        <MedicineTerms />
      </Sheet>
    </section>
  );
}

/** Below the stock list once the terms are accepted. */
export function TermsLine({ listDay }: { listDay: string }) {
  return (
    <p className="mt-12 text-[0.9375rem] text-muted">
      Medicine suggestions come from Common Drug Codes for India{listDay && `, ${formatDateIN(listDay)}`}, and include SNOMED CT® terms.{' '}
      <Link href="/medicine-terms" className="link">
        Terms
      </Link>
    </p>
  );
}
