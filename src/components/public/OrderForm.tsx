'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StoreLink as Link } from '@/components/StoreLink';
import { MagnifyingGlass, Minus, Plus, Printer, UploadSimple } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { TierGate } from '@/components/TierGate';
import { Check, Facts, Field, FieldError, Note, Status, focusFirstError } from '@/components/ui';
import { STATUTORY_HELPLINES, countLabel, formatDateIN, formatINR, isPublicItem, validateRxAgeDays } from '@/lib/compliance';
import { deliveryBlock, isEmail, isPhone, localDate, needsPrescription } from '@/lib/labels';
import { readUpload } from '@/lib/read-upload';
import { NO_CONNECTION } from '@/lib/sign-in';
import type { MedicineItem, RxOrderRecord, SubmittedFor } from '@/lib/types';
import { ConsentNotice, SubmittedForField } from './ConsentNotice';

interface CartLine {
  medicine: MedicineItem;
  quantity: number;
}

const maxQuantity = (m: MedicineItem) => (m.quantityAvailable > 0 ? Math.min(m.quantityAvailable, 50) : 10);

export function OrderForm({ addId }: { addId: string | null }) {
  const router = useRouter();
  const { hydrated, live, stock, dataVersion, delivers, storeProfile: s, pharmacistProfile, medicines, submitRxOrder } = useApp();
  const [cart, setCart] = useState<{ id: string; quantity: number }[]>([]);
  const [form, setForm] = useState({
    submittedFor: 'self' as SubmittedFor,
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    patientAddress: '',
    district: '',
    rxType: '' as '' | 'acute' | 'chronic',
    rxIssueDate: '',
    prescriberName: '',
    prescriberRegNo: '',
  });
  const [file, setFile] = useState<{ name: string; dataUrl: string } | null>(null);
  const [noSubstitution, setNoSubstitution] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  // Two quick taps can both arrive before the button is drawn as busy.
  const busy = useRef(false);
  const [refused, setRefused] = useState('');
  const [placed, setPlaced] = useState<RxOrderRecord | null>(null);
  const [upload, setUpload] = useState<'none' | 'sending' | 'done' | 'failed'>('none');
  const placedHeading = useRef<HTMLHeadingElement>(null);

  // Arriving from "Request delivery" on a medicine: add it once the live list has loaded.
  useEffect(() => {
    if (stock !== 'ready' || !addId) return;
    const m = medicines.find((x) => x.id === addId);
    if (m && isPublicItem(m) && !deliveryBlock(m)) setCart([{ id: m.id, quantity: 1 }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stock, addId, dataVersion]);

  useEffect(() => {
    if (!placed) return;
    window.scrollTo({ top: 0 });
    placedHeading.current?.focus({ preventScroll: true });
  }, [placed]);

  const lines = useMemo<CartLine[]>(
    () =>
      cart.flatMap((c) => {
        const medicine = medicines.find((m) => m.id === c.id);
        return medicine ? [{ medicine, quantity: c.quantity }] : [];
      }),
    [cart, medicines]
  );

  if ((hydrated || live) && !delivers && !placed) {
    return (
      <TierGate tier="pro" title="Home delivery">
        {null}
      </TierGate>
    );
  }

  const needsRx = lines.some((l) => needsPrescription(l.medicine.scheduleClass));
  const total = lines.reduce((sum, l) => sum + l.medicine.sellingPrice * l.quantity, 0);
  const totalMrp = lines.reduce((sum, l) => sum + l.medicine.mrp * l.quantity, 0);
  const returnCost = Math.max(0, ...lines.map((l) => l.medicine.returnShippingCost ?? 0));
  const rxAge = form.rxType && form.rxIssueDate ? validateRxAgeDays(form.rxIssueDate, form.rxType) : null;
  const outside = form.district === 'other';

  const clearError = (key: string) => setErrors(({ [key]: _fixed, ...rest }) => rest);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    clearError(key);
  };
  const setQuantity = (id: string, quantity: number) =>
    setCart((prev) => (quantity < 1 ? prev.filter((c) => c.id !== id) : prev.map((c) => (c.id === id ? { ...c, quantity } : c))));

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    try {
      setFile({ name: picked.name, dataUrl: await readUpload(picked, live ? { pdfMb: 10 } : {}) });
      clearError('file');
    } catch (error) {
      setFile(null);
      setErrors((prev) => ({ ...prev, file: (error as Error).message }));
    }
  };

  const sendPrescription = async (path: string) => {
    setUpload('sending');
    const arrived = await import('@/lib/customer-forms').then((forms) => forms.uploadPrescription(path, file!.dataUrl)).catch(() => false);
    setUpload(arrived ? 'done' : 'failed');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    const next: Record<string, string> = {};
    if (lines.length === 0) next.cart = 'Add at least one medicine.';
    const blocked = lines.find((l) => deliveryBlock(l.medicine));
    if (blocked) next.cart = `${blocked.medicine.brandName}: ${deliveryBlock(blocked.medicine)} Remove it to continue.`;
    if (needsRx) {
      if (!form.rxType) next.rxType = 'Choose what the prescription is for.';
      if (!form.rxIssueDate) next.rxIssueDate = 'Enter the date on the prescription.';
      else if (rxAge && !rxAge.valid) next.rxIssueDate = rxAge.message!;
      if (form.prescriberName.trim().length < 3) next.prescriberName = 'Enter the doctor’s name.';
      if (form.prescriberRegNo.trim().length < 3) next.prescriberRegNo = 'Enter the registration number printed on the prescription.';
      if (!file) next.file = 'Add a photo or PDF of the prescription.';
      if (!noSubstitution) next.noSubstitution = 'Tick the box to continue.';
    }
    if (form.patientName.trim().length < 2) next.patientName = 'Enter your name.';
    if (!isPhone(form.patientPhone)) next.patientPhone = 'Enter a 10-digit phone number.';
    if (!isEmail(form.patientEmail)) next.patientEmail = 'Enter an email address. We send your bill there.';
    if (!form.district) next.district = 'Choose the district.';
    if (outside) next.district = `We can deliver only within ${s.revenueDistrict}.`;
    if (form.patientAddress.trim().length < 10) next.patientAddress = 'Enter the full address with house number and pincode.';
    if (!consent) next.consent = 'required';
    setErrors(next);
    setRefused('');
    if (Object.keys(next).length > 0) return focusFirstError();

    busy.current = true;
    setSending(true);
    const sent = await submitRxOrder({
      submittedFor: form.submittedFor,
      patientName: form.patientName.trim(),
      patientAddress: form.patientAddress.trim(),
      patientPhone: form.patientPhone.trim(),
      patientEmail: form.patientEmail.trim(),
      deliveryDistrict: form.district,
      rxType: form.rxType || 'acute',
      rxIssueDate: needsRx ? form.rxIssueDate : '',
      prescriberName: needsRx ? form.prescriberName.trim() : '',
      prescriberRegNo: needsRx ? form.prescriberRegNo.trim() : '',
      rxFileName: needsRx ? file!.name : '',
      rxFileDataUrl: needsRx ? file!.dataUrl : undefined,
      items: lines.map(({ medicine: m, quantity }) => ({
        medicineId: m.id,
        skuCode: m.skuCode,
        brandName: m.brandName,
        genericName: m.genericName,
        quantity,
        unitMrp: m.mrp,
        unitPrice: m.sellingPrice,
        priorPrice30d: m.priorPrice30d,
        scheduleClass: m.scheduleClass,
        countryOfOrigin: m.countryOfOrigin,
        bestBeforeDate: m.bestBeforeDate,
        netQuantityLmpc: m.netQuantityLmpc,
      })),
      totalMrp,
      totalPayable: total,
      returnShippingCost: returnCost,
      noSubstitutionAcknowledged: noSubstitution,
      consentLanguage: lang,
      consentGiven: true,
    });
    if (sent.ok) {
      if (sent.value.rxUploadPath) await sendPrescription(sent.value.rxUploadPath);
      setPlaced(sent.value);
    } else {
      setRefused(sent.message);
      // A price or the stock may have changed. This reads them again and leaves the form as it is.
      if (live && sent.message !== NO_CONNECTION) router.refresh();
    }
    busy.current = false;
    setSending(false);
  };

  if (placed) {
    return (
      <section className="wrap max-w-2xl! pt-12 sm:pt-16">
        <h1 ref={placedHeading} tabIndex={-1} className="title outline-none">
          {upload === 'none' || upload === 'done' ? 'Your request is with the pharmacist' : 'Your prescription still has to be sent'}
        </h1>
        <p className="mt-3 text-lg text-muted">
          {pharmacistProfile.fullName} checks it before anything is packed. We’ll call {placed.patientPhone} to confirm payment and delivery.
        </p>
        {(upload === 'sending' || upload === 'failed') && (
          <Note tone="bad" className="mt-6">
            <p role="alert">We have your order, but the prescription didn’t arrive. The pharmacist can’t approve it without one.</p>
            <button type="button" className="btn btn-primary mt-3" onClick={() => upload === 'failed' && void sendPrescription(placed.rxUploadPath!)}>
              {upload === 'sending' ? 'Sending…' : 'Send the prescription again'}
            </button>
            <p className="mt-3">Keep this page open until it is sent. If it keeps failing, call {s.phone || s.grievanceOfficerPhone}.</p>
          </Note>
        )}
        <Facts
          className="mt-8 border-y border-line"
          items={[
            ['Order number', placed.orderCode],
            ...placed.items.map((i): [string, React.ReactNode] => [`${i.brandName} × ${i.quantity}`, formatINR(i.unitPrice * i.quantity)]),
            ['Total', formatINR(placed.totalPayable)],
            ['Deliver to', `${placed.patientAddress}, ${placed.deliveryDistrict}`],
            ['Bill sent to', placed.patientEmail],
          ]}
        />
        <p className="mt-4 text-muted">
          To cancel or withdraw your consent, call {s.phone || s.grievanceOfficerPhone} or email{' '}
          <a className="link" href={`mailto:${s.grievanceOfficerEmail}`}>
            {s.grievanceOfficerEmail}
          </a>{' '}
          with the order number.
        </p>
        <div className="no-print mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={20} aria-hidden="true" /> Print or save a copy
          </button>
          <Link href="/medicines" className="btn btn-soft">
            Back to medicines
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="wrap pt-10 sm:pt-14">
      <h1 className="title">Home delivery in {s.revenueDistrict}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Send your order and prescription. A registered pharmacist checks every order before it leaves the store.
      </p>

      <div className="mt-10 grid items-start gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-14">
          <section>
            <h2 className="heading">Medicines</h2>
            <MedicinePicker
              cart={cart}
              onAdd={(id) => {
                setCart((prev) => [...prev, { id, quantity: 1 }]);
                clearError('cart');
              }}
              error={errors.cart}
            />
            {lines.length > 0 && (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {lines.map(({ medicine: m, quantity }) => (
                  <li key={m.id} className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 pl-5">
                    {needsPrescription(m.scheduleClass) && <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[3px] rounded-full bg-rx" />}
                    <div className="min-w-0 flex-1 basis-60 [overflow-wrap:anywhere]">
                      <p className="font-semibold">{m.brandName}</p>
                      <p className="leading-snug text-muted">
                        {m.netQuantityLmpc || m.packSize}.{m.countryOfOrigin && ` Made in ${m.countryOfOrigin}.`}
                        {m.bestBeforeDate && ` Best before ${formatDateIN(m.bestBeforeDate)}.`}
                      </p>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="flex items-center rounded-control bg-tint">
                        <button
                          type="button"
                          className="btn size-11 p-0!"
                          aria-label={quantity === 1 ? `Remove ${m.brandName}` : `One less ${m.brandName}`}
                          onClick={() => setQuantity(m.id, quantity - 1)}
                        >
                          <Minus size={18} aria-hidden="true" />
                        </button>
                        <span role="status" aria-label={`${m.brandName} quantity ${quantity}`} className="min-w-7 text-center font-semibold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          className="btn size-11 p-0!"
                          aria-label={`One more ${m.brandName}`}
                          disabled={quantity >= maxQuantity(m)}
                          onClick={() => setQuantity(m.id, quantity + 1)}
                        >
                          <Plus size={18} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="min-w-20 text-right leading-snug">
                        <span className="block font-semibold">{formatINR(m.sellingPrice * quantity)}</span>
                        {m.sellingPrice < m.mrp && <span className="block text-[0.9375rem] text-muted">MRP {formatINR(m.mrp * quantity)}</span>}
                      </p>
                    </div>
                    {m.sellingPrice < m.mrp && m.priorPrice30d > 0 && (
                      <p className="-mt-2 basis-full text-[0.9375rem] text-muted">Lowest price in the last 30 days: {formatINR(m.priorPrice30d)} each</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {needsRx && (
            <section>
              <h2 className="heading">Prescription</h2>
              <p className="mt-1 text-muted">You can also email it to {s.registeredRxEmail} from your own address.</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="What is it for?" error={errors.rxType}>
                  {(p) => (
                    <select {...p} className="input" value={form.rxType} onChange={set('rxType')}>
                      <option value="">Choose</option>
                      <option value="acute">A short illness</option>
                      <option value="chronic">A long-term condition</option>
                    </select>
                  )}
                </Field>
                <Field
                  label="Date on the prescription"
                  error={errors.rxIssueDate ?? (rxAge && !rxAge.valid ? rxAge.message! : undefined)}
                  hint={form.rxType ? `Accepted up to ${form.rxType === 'chronic' ? 30 : 7} days after it was written.` : undefined}
                >
                  {(p) => <input {...p} type="date" className="input" max={hydrated ? localDate() : undefined} value={form.rxIssueDate} onChange={set('rxIssueDate')} />}
                </Field>
                <Field label="Doctor’s name" error={errors.prescriberName}>
                  {(p) => <input {...p} className="input" maxLength={120} value={form.prescriberName} onChange={set('prescriberName')} />}
                </Field>
                <Field label="Doctor’s registration number" error={errors.prescriberRegNo}>
                  {(p) => <input {...p} className="input" maxLength={60} value={form.prescriberRegNo} onChange={set('prescriberRegNo')} />}
                </Field>
              </div>
              <div className="mt-5">
                <label
                  className={`flex min-h-24 cursor-pointer items-center gap-4 rounded-panel border-[1.5px] border-dashed px-5 py-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue ${errors.file ? 'border-bad' : 'border-edge hover:border-blue'}`}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="sr-only"
                    aria-invalid={errors.file ? true : undefined}
                    aria-describedby="rx-file-error"
                    onChange={pick}
                  />
                  {file?.dataUrl.startsWith('data:image') ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={file.dataUrl} alt="" className="h-16 w-12 shrink-0 rounded-[6px] object-cover" />
                  ) : (
                    <UploadSimple size={26} aria-hidden="true" className="shrink-0 text-blue" />
                  )}
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium">{file ? file.name : 'Add a photo or PDF of the prescription'}</span>
                    <span className="text-[0.9375rem] text-muted">{file ? 'Tap to choose a different file' : 'Show the doctor’s name, signature, date and dose'}</span>
                  </span>
                </label>
                <div id="rx-file-error" role="alert">
                  {errors.file && <FieldError>{errors.file}</FieldError>}
                </div>
              </div>
              <Check
                className="mt-3"
                checked={noSubstitution}
                onChange={(v) => {
                  setNoSubstitution(v);
                  clearError('noSubstitution');
                }}
                error={errors.noSubstitution}
              >
                I understand the pharmacy sends the exact medicine prescribed and won’t swap it for another brand
              </Check>
            </section>
          )}

          <section>
            <h2 className="heading">Delivery details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <SubmittedForField value={form.submittedFor} onChange={(v) => setForm((f) => ({ ...f, submittedFor: v }))} />
              </div>
              <Field label="Your name" error={errors.patientName}>
                {(p) => <input {...p} className="input" autoComplete="name" maxLength={120} value={form.patientName} onChange={set('patientName')} />}
              </Field>
              <Field label="Phone" error={errors.patientPhone}>
                {(p) => <input {...p} type="tel" className="input" autoComplete="tel" maxLength={16} value={form.patientPhone} onChange={set('patientPhone')} />}
              </Field>
              <Field label="Email" error={errors.patientEmail} hint="Your bill is sent here.">
                {(p) => <input {...p} type="email" className="input" autoComplete="email" maxLength={160} value={form.patientEmail} onChange={set('patientEmail')} />}
              </Field>
              <Field label="District" error={errors.district}>
                {(p) => (
                  <select {...p} className="input" value={form.district} onChange={set('district')}>
                    <option value="">Choose</option>
                    <option value={s.revenueDistrict}>{s.revenueDistrict}</option>
                    <option value="other">Another district</option>
                  </select>
                )}
              </Field>
              {outside && !errors.district && (
                <Note tone="warn" role="status" className="sm:col-span-2">
                  The law lets us deliver only within {s.revenueDistrict}. You can still collect from the counter.
                </Note>
              )}
              <Field label="Full address" error={errors.patientAddress} className="sm:col-span-2">
                {(p) => (
                  <textarea {...p} className="input min-h-24" autoComplete="street-address" maxLength={400} value={form.patientAddress} onChange={set('patientAddress')} />
                )}
              </Field>
            </div>
          </section>

          <ConsentNotice
            kind="order"
            lang={lang}
            onLang={setLang}
            checked={consent}
            onChange={(v) => {
              setConsent(v);
              clearError('consent');
            }}
            invalid={Boolean(errors.consent)}
          />
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-panel bg-tint p-6">
            <h2 className="heading">Your order</h2>
            <dl className="mt-4 space-y-2.5">
              <SummaryRow label={countLabel(lines.length, 'medicine')} value={formatINR(total)} />
              {totalMrp > total && <SummaryRow label="MRP for the same items" value={formatINR(totalMrp)} muted />}
              <SummaryRow label="GST" value="Included" muted />
              <SummaryRow label="Delivery" value={formatINR(0)} muted />
              <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3.5 text-xl font-semibold">
                <dt>Total to pay</dt>
                <dd>{formatINR(total)}</dd>
              </div>
            </dl>
            <button type="submit" className="btn btn-primary mt-5 w-full" disabled={!hydrated}>
              {sending ? 'Sending…' : 'Send to pharmacist'}
            </button>
            {refused && (
              <Note tone="bad" role="alert" className="mt-3">
                {refused}
              </Note>
            )}
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="mt-3 text-[0.9375rem] font-medium text-bad">
                {countLabel(Object.keys(errors).length, 'thing needs', 'things need')} your attention.
              </p>
            )}
            <p className="mt-3 text-[0.9375rem] text-muted">Nothing to pay now. We confirm payment by phone once the order is approved.</p>
          </div>
          <div className="mt-6 space-y-3 px-1 text-[0.9375rem] text-muted">
            <p>
              {returnCost > 0 && <>Sending something back costs {formatINR(returnCost)}, and only if you return it. </>}
              {s.returnPolicy}
            </p>
            <p>
              <Link href="/policies" className="link">
                Delivery, returns and complaints
              </Link>
              <br />
              <Link href="/policies#audit" className="link">
                Fair practice certificate
              </Link>
            </p>
            <p>Consumer helpline {STATUTORY_HELPLINES.nchPhone}{s.nchPartnerId && ` (our partner number is ${s.nchPartnerId})`}</p>
          </div>
        </aside>
      </div>
    </form>
  );
}

function SummaryRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${muted ? 'text-muted' : 'font-medium'}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function MedicinePicker({ cart, onAdd, error }: { cart: { id: string }[]; onAdd: (id: string) => void; error?: string }) {
  const { medicines, stock } = useApp();
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? medicines.filter((m) => isPublicItem(m) && `${m.brandName} ${m.genericName} ${m.skuCode}`.toLowerCase().includes(q)) : []),
    [medicines, q]
  );

  return (
    <div className="mt-4">
      <Field label="Find a medicine" error={error}>
        {(p) => (
          <div className="relative">
            <MagnifyingGlass size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              {...p}
              ref={input}
              type="search"
              autoComplete="off"
              className="input pl-11!"
              placeholder="Name or salt"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          </div>
        )}
      </Field>
      {q && (
        <div className="mt-2 rounded-panel bg-tint px-4 py-1">
          {matches.length === 0 ? (
            <p role="status" className="py-4 text-muted">
              {stock === 'loading'
                ? 'Loading the medicines…'
                : stock === 'failed'
                  ? 'We couldn’t load the medicines. Check your connection and reload the page.'
                  : `No match for “${query.trim()}”.`}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {matches.slice(0, 6).map((m) => {
                const block = deliveryBlock(m);
                const added = cart.some((c) => c.id === m.id);
                return (
                  <li key={m.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0 leading-snug [overflow-wrap:anywhere]">
                      <p className="font-semibold">{m.brandName}</p>
                      <p className="text-[0.9375rem] text-muted">{block ?? `${m.packSize}, ${formatINR(m.sellingPrice)}`}</p>
                    </div>
                    {block ? (
                      <Status tone="plain" className="shrink-0 text-[0.9375rem]">
                        Not delivered
                      </Status>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm shrink-0"
                        disabled={added}
                        aria-label={added ? `${m.brandName} added` : `Add ${m.brandName}`}
                        onClick={() => {
                          onAdd(m.id);
                          setQuery('');
                          input.current?.focus();
                        }}
                      >
                        {added ? 'Added' : 'Add'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {matches.length > 6 && <p className="border-t border-line py-3 text-[0.9375rem] text-muted">{matches.length - 6} more. Type more of the name.</p>}
        </div>
      )}
    </div>
  );
}
