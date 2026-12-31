'use client';

import React, { useEffect, useRef, useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { TierGate } from '@/components/TierGate';
import { Facts, Field, Note, Segmented, focusFirstError } from '@/components/ui';
import { formatDateTimeIST } from '@/lib/compliance';
import { isEmail, isPhone, telHref } from '@/lib/labels';
import type { InquiryRecord, SubmittedFor } from '@/lib/types';
import { ConsentNotice, SubmittedForField } from './ConsentNotice';

type Topic = 'availability' | 'complaint';

export function InquiryForm({ about, initialTopic }: { about: string; initialTopic: Topic }) {
  const { hydrated, live, answers, inquiries, storeProfile: s, submitInquiry } = useApp();
  const empty = {
    submittedFor: 'self' as SubmittedFor,
    patientName: '',
    phone: '',
    email: '',
    medicineQuery: about,
    preferredContact: 'phone' as 'phone' | 'email',
    notes: '',
  };
  const [topic, setTopic] = useState<Topic>(initialTopic);
  const [form, setForm] = useState(empty);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  // Two quick taps can both arrive before the button is drawn as busy.
  const busy = useRef(false);
  const [refused, setRefused] = useState('');
  const [receipt, setReceipt] = useState<InquiryRecord | null>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!receipt) return;
    window.scrollTo({ top: 0 });
    receiptHeading.current?.focus({ preventScroll: true });
  }, [receipt]);

  if ((hydrated || live) && !answers && !receipt) {
    return (
      <>
        <TierGate tier="growth" title="Asking a question">
          {null}
        </TierGate>
        {/* People who already wrote in can always take their consent back. */}
        {(live || inquiries.length > 0) && (
          <div className="wrap max-w-2xl! pb-10">
            <WithdrawConsent />
          </div>
        )}
      </>
    );
  }

  const complaint = topic === 'complaint';
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors(({ [key]: _fixed, ...rest }) => rest);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const next: Record<string, string> = {};
    if (form.patientName.trim().length < 2) next.patientName = 'Enter your name.';
    if (!isPhone(form.phone)) next.phone = 'Enter a 10-digit phone number.';
    if (form.email.trim() ? !isEmail(form.email) : form.preferredContact === 'email') next.email = 'Enter an email address like name@example.com.';
    if (form.medicineQuery.trim().length < 3) next.medicineQuery = complaint ? 'Tell us what went wrong.' : 'Enter the medicine name.';
    if (!consent) next.consent = 'required';
    setErrors(next);
    setRefused('');
    if (Object.keys(next).length > 0) return focusFirstError();
    busy.current = true;
    setSending(true);
    const sent = await submitInquiry({
      ...form,
      topic,
      patientName: form.patientName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      medicineQuery: form.medicineQuery.trim(),
      notes: form.notes.trim(),
      consentLanguage: lang,
      consentGiven: true,
    });
    busy.current = false;
    setSending(false);
    if (sent.ok) setReceipt(sent.value);
    else setRefused(sent.message);
  };

  if (receipt) {
    return (
      <section className="wrap max-w-2xl! pt-12 sm:pt-16">
        <h1 ref={receiptHeading} tabIndex={-1} className="title outline-none">
          {receipt.topic === 'complaint' ? 'We have your complaint' : 'We have your question'}
        </h1>
        <p className="mt-3 text-lg text-muted">
          {receipt.topic === 'complaint'
            ? `${s.grievanceOfficerName} will confirm within 48 hours and settle it within 1 month.`
            : `We’ll reply by ${receipt.preferredContact}.${s.operatingHours ? ` Our hours: ${s.operatingHours}.` : ''}`}
        </p>
        <Facts
          className="mt-8 border-y border-line"
          items={[
            ['Reference', receipt.referenceCode],
            ['Sent', formatDateTimeIST(receipt.createdAt)],
            ['Name', receipt.patientName],
            ['Phone', receipt.phone],
            ['Email', receipt.email],
            [receipt.topic === 'complaint' ? 'Complaint' : 'Medicine', receipt.medicineQuery],
            ['Details', receipt.notes],
          ]}
        />
        <p className="mt-4 text-muted">Keep the reference. You need it to ask about this message or to withdraw your consent.</p>
        <div className="no-print mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={20} aria-hidden="true" /> Print or save a copy
          </button>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              setForm({ ...empty, medicineQuery: '' });
              setConsent(false);
              setReceipt(null);
            }}
          >
            Send another
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="wrap grid gap-x-16 gap-y-16 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div>
        <h1 className="title">{complaint ? 'Make a complaint' : 'Ask about a medicine'}</h1>
        <p className="mt-3 text-lg text-muted">
          {complaint
            ? 'You will get a reference number and a copy for your records.'
            : 'We’ll check the shelf and call or email you back. This is not an order.'}
        </p>

        <form noValidate onSubmit={submit} className="mt-7 space-y-5">
          <Segmented<Topic>
            label="What is this about?"
            value={topic}
            onChange={setTopic}
            options={[
              { value: 'availability', label: 'Medicine question' },
              { value: 'complaint', label: 'Complaint' },
            ]}
          />
          <Field label={complaint ? 'What went wrong?' : 'Medicine name and strength'} error={errors.medicineQuery}>
            {(p) =>
              complaint ? (
                <textarea {...p} className="input min-h-28" maxLength={1000} value={form.medicineQuery} onChange={set('medicineQuery')} />
              ) : (
                <input {...p} className="input" maxLength={200} value={form.medicineQuery} onChange={set('medicineQuery')} />
              )
            }
          </Field>
          <Field label={complaint ? 'Bill or order number' : 'Anything else we should know?'} optional>
            {(p) => <input {...p} className="input" maxLength={500} value={form.notes} onChange={set('notes')} />}
          </Field>
          <SubmittedForField value={form.submittedFor} onChange={(v) => setForm((f) => ({ ...f, submittedFor: v }))} />
          <Field label="Your name" error={errors.patientName}>
            {(p) => <input {...p} className="input" autoComplete="name" maxLength={120} value={form.patientName} onChange={set('patientName')} />}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Phone" error={errors.phone}>
              {(p) => <input {...p} type="tel" className="input" autoComplete="tel" maxLength={16} value={form.phone} onChange={set('phone')} />}
            </Field>
            <Field label="Email" optional={form.preferredContact === 'phone'} error={errors.email}>
              {(p) => <input {...p} type="email" className="input" autoComplete="email" maxLength={160} value={form.email} onChange={set('email')} />}
            </Field>
          </div>
          <Field label="How should we reply?" className="sm:max-w-[calc(50%-10px)]">
            {(p) => (
              <select {...p} className="input" value={form.preferredContact} onChange={set('preferredContact')}>
                <option value="phone">Call me</option>
                <option value="email">Email me</option>
              </select>
            )}
          </Field>
          <ConsentNotice
            kind="inquiry"
            lang={lang}
            onLang={setLang}
            checked={consent}
            onChange={(v) => {
              setConsent(v);
              setErrors(({ consent: _fixed, ...rest }) => rest);
            }}
            invalid={Boolean(errors.consent)}
          />
          <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={!hydrated}>
            {sending ? 'Sending…' : complaint ? 'Send complaint' : 'Send question'}
          </button>
          {refused && (
            <Note tone="bad" role="alert">
              {refused}
            </Note>
          )}
        </form>
      </div>

      <aside className="space-y-12">
        <WithdrawConsent />
        <section>
          <h2 className="heading">Person in charge of complaints</h2>
          <Facts
            className="mt-3 border-y border-line"
            items={[
              ['Name', s.grievanceOfficerName],
              ['Role', s.grievanceOfficerDesignation],
              [
                'Phone',
                <a key="p" className="link" href={telHref(s.grievanceOfficerPhone)}>
                  {s.grievanceOfficerPhone}
                </a>,
              ],
              [
                'Email',
                <a key="e" className="link" href={`mailto:${s.grievanceOfficerEmail}`}>
                  {s.grievanceOfficerEmail}
                </a>,
              ],
            ]}
          />
          <p className="mt-4 text-muted">
            Complaints are confirmed within 48 hours and settled within 1 month.{' '}
            <Link href="/policies" className="link">
              Read the full policy
            </Link>
          </p>
        </section>
      </aside>
    </div>
  );
}

function WithdrawConsent() {
  const { hydrated, storeProfile: s, withdrawInquiryConsent } = useApp();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <section>
      <h2 className="heading">Withdraw your consent</h2>
      <p className="mt-2 text-muted">Enter the reference from your receipt and we remove your details.</p>
      <form
        noValidate
        className="mt-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const ref = code.trim().toUpperCase();
          if (!ref) return setResult({ ok: false, text: 'Enter your reference, for example INQ-2026-041205.' });
          setBusy(true);
          const done = await withdrawInquiryConsent(ref);
          setBusy(false);
          if (!done.ok) setResult({ ok: false, text: done.message });
          else if (done.value) {
            setCode('');
            setResult({ ok: true, text: `Consent withdrawn for ${ref}. We removed your details and won’t contact you about it again.` });
          } else {
            setResult({ ok: false, text: `We can’t find ${ref}. Check the reference${s.grievanceOfficerPhone ? ` or call ${s.grievanceOfficerPhone}` : ''}.` });
          }
        }}
      >
        <Field label="Reference" error={result && !result.ok ? result.text : undefined}>
          {(p) => (
            <input
              {...p}
              className="input"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={30}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setResult(null);
              }}
            />
          )}
        </Field>
        <button type="submit" className="btn btn-soft mt-3" disabled={!hydrated}>
          {busy ? 'Withdrawing…' : 'Withdraw consent'}
        </button>
        <div role="status">{result?.ok && <Note tone="ok" className="mt-4">{result.text}</Note>}</div>
      </form>
    </section>
  );
}
