'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { PostgrestError } from '@supabase/supabase-js';
import { Check, Field, Note, Status, focusFirstError, useToast } from '@/components/ui';
import type { Invitation, Person, Role } from '@/lib/access';
import { formatDateIN } from '@/lib/compliance';
import { databaseMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

interface Props {
  pharmacyId: string;
  storeName: string;
  /** The signed-in person. */
  me: string;
  /** An admin can remove anyone and invites owners. An owner manages staff. */
  viewer: 'admin' | 'owner' | 'staff';
  people: Person[];
  invitations: Invitation[];
}

const ROLE = { owner: 'Owner', staff: 'Staff' } as const;

export function People({ pharmacyId, storeName, me, viewer, people, invitations }: Props) {
  const isOwner = viewer === 'owner';
  const invites: Role | null = viewer === 'admin' ? 'owner' : isOwner ? 'staff' : null;
  const manages = (role: Role) => viewer === 'admin' || (isOwner && role === 'staff');
  const router = useRouter();
  const toast = useToast();
  const [refreshing, startRefresh] = useTransition();
  /** Which button was pressed. */
  const [pressed, setPressed] = useState('');
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const busy = working || refreshing;
  const spins = (button: string) => busy && pressed === button;

  /** Buttons are only for convenience: the database checks every one of these again. */
  const run = async (button: string, request: PromiseLike<{ data: unknown[] | null; error: PostgrestError | null }>, done: string) => {
    setPressed(button);
    setWorking(true);
    setProblem('');
    const { data, error } = await request;
    setWorking(false);
    startRefresh(() => router.refresh());
    if (error) {
      setProblem(databaseMessage(error));
      return false;
    }
    // The database skips rows a person may not touch instead of complaining.
    if (!data?.length) {
      setProblem('Nothing was changed. Someone else may have changed it first.');
      return false;
    }
    toast(done);
    return true;
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    const refuse = (message: string) => {
      setEmailError(message);
      focusFirstError();
    };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) return refuse('Enter an email address, like name@example.com.');
    if (invitations.some((i) => i.email === address)) return refuse('This address is already invited. See the list above.');
    const db = browserClient();
    const sent = await run('invite', db.from('invitations').insert({ pharmacy_id: pharmacyId, email: address, role: invites }).select('id'), `${address} invited`);
    if (sent) setEmail('');
  };

  const inviteAgain = async (i: Invitation) => {
    const db = browserClient();
    if (await run(`again ${i.id}`, db.from('invitations').delete().eq('id', i.id).select('id'), 'Old invitation removed'))
      await run(`again ${i.id}`, db.from('invitations').insert({ pharmacy_id: pharmacyId, email: i.email, role: i.role }).select('id'), `${i.email} invited again`);
  };

  const copyMessage = async (i: Invitation) => {
    const text = `${storeName} has invited you to its pharmacy dashboard. Open ${window.location.origin}/signin and sign in with ${i.email} by ${formatDateIN(i.until)}.`;
    try {
      await navigator.clipboard.writeText(text);
      toast('Message copied');
    } catch {
      window.prompt('Copy this message:', text);
    }
  };

  return (
    <section className="mt-14">
      <h2 className="heading">People</h2>
      <p className="mt-1 text-muted">
        {viewer === 'admin'
          ? 'You invite owners. They invite their own staff.'
          : isOwner
            ? 'Staff can update stock and answer customers. Only owners change licence details and people.'
            : 'Only an owner can change who has access.'}
      </p>
      {problem && (
        <Note tone="bad" role="alert" className="mt-4">
          {problem}
        </Note>
      )}

      {people.length === 0 && <p className="mt-5 border-y border-line py-4">Nobody has joined yet.</p>}
      <ul className={people.length > 0 ? 'mt-5 divide-y divide-line border-y border-line' : undefined}>
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
            <div className="min-w-0 flex-1 basis-64 leading-snug [overflow-wrap:anywhere]">
              <p className="text-[1.0625rem] font-semibold">
                {p.name}
                {p.id === me && <span className="font-normal text-muted"> (you)</span>}
              </p>
              <p className="text-muted">
                {ROLE[p.role]}
                {!isOwner && p.isPharmacist && ', registered pharmacist'}
              </p>
              {isOwner && (
                <Check
                  checked={p.isPharmacist}
                  disabled={busy}
                  hint="Can approve home delivery orders"
                  onChange={(on) =>
                    void run(
                      'mark',
                      browserClient().from('members').update({ is_pharmacist: on }).eq('pharmacy_id', pharmacyId).eq('user_id', p.id).select('user_id'),
                      on ? `${p.name} can now approve orders` : `${p.name} can no longer approve orders`
                    )
                  }
                >
                  Registered pharmacist
                </Check>
              )}
            </div>
            {manages(p.role) && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={busy}
                aria-busy={spins(`remove ${p.id}`)}
                aria-label={`Remove ${p.name}`}
                onClick={() => {
                  const last = p.role === 'owner' && people.filter((o) => o.role === 'owner').length === 1;
                  if (!window.confirm(`Remove ${p.name}? They lose access to ${storeName} at once.${last ? ' It will have no owner until you invite one.' : ''}`)) return;
                  void run(
                    `remove ${p.id}`,
                    browserClient().from('members').delete().eq('pharmacy_id', pharmacyId).eq('user_id', p.id).select('user_id'),
                    `${p.name} removed`
                  );
                }}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      {invites && invitations.length > 0 && (
        <>
          <h3 className="mt-10 text-[1.0625rem] font-semibold">Invited, not joined yet</h3>
          <p className="mt-1 text-muted">We don’t email them. Copy the message and send it yourself, for example on WhatsApp.</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-64 leading-snug [overflow-wrap:anywhere]">
                  <p className="font-medium">{i.email}</p>
                  <Status tone={i.expired ? 'bad' : 'plain'} className="text-[0.9375rem]">
                    {ROLE[i.role]}, {i.expired ? 'invitation ended' : `open until ${formatDateIN(i.until)}`}
                  </Status>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!i.expired && (
                    <button type="button" className="btn btn-soft btn-sm" aria-label={`Copy the message for ${i.email}`} onClick={() => void copyMessage(i)}>
                      Copy message
                    </button>
                  )}
                  {manages(i.role) && i.expired && (
                    <button type="button" className="btn btn-soft btn-sm" disabled={busy} aria-busy={spins(`again ${i.id}`)} aria-label={`Invite ${i.email} again`} onClick={() => void inviteAgain(i)}>
                      Invite again
                    </button>
                  )}
                  {manages(i.role) && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      aria-label={`Cancel the invitation for ${i.email}`}
                      aria-busy={spins(`cancel ${i.id}`)}
                      onClick={() => void run(`cancel ${i.id}`, browserClient().from('invitations').delete().eq('id', i.id).select('id'), 'Invitation cancelled')}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {invites && (
        <form noValidate onSubmit={(e) => void invite(e)} className="mt-10 max-w-md">
          <Field label={invites === 'owner' ? 'Invite an owner' : 'Invite someone on your staff'} error={emailError} hint="They sign in with a code sent to this email.">
            {(p) => (
              <input
                {...p}
                type="email"
                className="input"
                autoComplete="off"
                maxLength={160}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError('');
                }}
              />
            )}
          </Field>
          <button type="submit" className="btn btn-primary mt-4" disabled={busy} aria-busy={spins('invite')}>
            Invite
          </button>
        </form>
      )}
    </section>
  );
}
