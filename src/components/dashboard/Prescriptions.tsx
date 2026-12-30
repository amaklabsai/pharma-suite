'use client';

import React, { useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { CaretRight, Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { Sheet } from '@/components/Sheet';
import { Check, Empty, Facts, Field, Note, Segmented, Status, useToast } from '@/components/ui';
import { countLabel, formatDateIN, formatDateTimeIST, formatINR } from '@/lib/compliance';
import { pharmacistActor } from '@/lib/disclosures';
import { ORDER_LABEL, SCHEDULE_LABEL, isCounterOnly, needsPrescription, telHref } from '@/lib/labels';
import type { MedicineItem, Rule65Checklist, RxOrderRecord } from '@/lib/types';
import { usePaged } from '@/lib/use-paged';
import { SectionTitle } from '@/components/SectionTitle';

type Filter = RxOrderRecord['verificationStatus'];

const CHECKS: { key: keyof Rule65Checklist; label: string }[] = [
  { key: 'prescriberIdentityVerified', label: 'The doctor’s name, signature and registration are genuine' },
  { key: 'patientIdentityVerified', label: 'The patient’s name and address match the order' },
  { key: 'rxDateWithinLimit', label: 'The prescription date matches and is still valid' },
  { key: 'dosageAndQtyLegible', label: 'Medicine, dose and quantity are readable and match' },
  { key: 'noSubstitutionLocked', label: 'We are sending exactly what was prescribed' },
  { key: 'notExcludedSchedule', label: 'Nothing here is counter-only or banned' },
];

export const needsRx = (o: RxOrderRecord) => o.items.some((i) => needsPrescription(i.scheduleClass));

/** Facts the app can check itself. Any of these stops an approval, whatever is ticked. */
export function orderProblems(o: RxOrderRecord, medicines: MedicineItem[], storeDistrict: string): string[] {
  const problems: string[] = [];
  if (o.items.length === 0) problems.push('The order has no medicines.');
  for (const item of o.items) {
    const m = medicines.find((x) => x.id === item.medicineId);
    if (item.scheduleClass === 'H1' || item.scheduleClass === 'X' || item.scheduleClass === 'NDPS' || (m && isCounterOnly(m)))
      problems.push(`${item.brandName} can be sold only at the counter.`);
    if (m?.isBannedFdc) problems.push(`${item.brandName} is a banned combination.`);
    if (item.bestBeforeDate && new Date(`${item.bestBeforeDate}T23:59:59`) < new Date()) problems.push(`${item.brandName} is past its best-before date.`);
    if (item.unitPrice > item.unitMrp) problems.push(`${item.brandName} is priced above MRP.`);
  }
  if (o.deliveryDistrict.trim().toLowerCase() !== storeDistrict.trim().toLowerCase())
    problems.push(`The address is in ${o.deliveryDistrict || 'an unknown district'}. We can deliver only within ${storeDistrict}.`);
  if (needsRx(o)) {
    const limit = o.rxType === 'chronic' ? 30 : 7;
    const age = Math.floor((new Date(o.createdAt).getTime() - new Date(`${o.rxIssueDate}T00:00:00`).getTime()) / 86400000);
    if (!o.rxIssueDate || Number.isNaN(age)) problems.push('The prescription date is missing.');
    else if (age > limit) problems.push(`The prescription was ${age} days old when ordered. The limit is ${limit} days.`);
    else if (age < -1) problems.push('The prescription is dated after the order.');
    if (!o.rxFileName) problems.push('No prescription was uploaded.');
  }
  return [...new Set(problems)];
}

export function Prescriptions() {
  const { rxOrders, medicines, storeProfile } = useApp();
  const [filter, setFilter] = useState<Filter>('pending');
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = rxOrders.filter((o) => o.verificationStatus === filter);
  const { visible, remaining, showMore } = usePaged(rows, filter);
  const open = rxOrders.find((o) => o.id === openId) ?? null;

  return (
    <>
      <SectionTitle title="Prescriptions">Check each order yourself before it leaves the store. Nothing is approved automatically.</SectionTitle>
      <Segmented<Filter>
        label="Show"
        className="mt-7"
        value={filter}
        onChange={setFilter}
        options={(['pending', 'approved', 'rejected'] as const).map((v) => ({
          value: v,
          label: `${ORDER_LABEL[v].text} (${rxOrders.filter((o) => o.verificationStatus === v).length})`,
        }))}
      />
      <div className="mt-6">
        {rows.length === 0 ? (
          <Empty title={filter === 'pending' ? 'No prescriptions waiting' : `Nothing ${filter} yet`}>
            {filter === 'pending' ? 'New home delivery orders appear here.' : undefined}
          </Empty>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map((o) => {
              const problems = filter === 'pending' ? orderProblems(o, medicines, storeProfile.revenueDistrict) : [];
              return (
                <li key={o.id}>
                  <button type="button" onClick={() => setOpenId(o.id)} className="group flex w-full items-center gap-5 py-4 text-left">
                    <span className="min-w-0 flex-1 leading-snug [overflow-wrap:anywhere]">
                      <span className="block text-[1.0625rem] font-semibold">{o.patientName}</span>
                      <span className="block text-muted">{o.items.map((i) => `${i.brandName} × ${i.quantity}`).join(', ')}</span>
                      {problems.length > 0 && (
                        <Status tone="bad" className="mt-1 text-[0.9375rem]">
                          {countLabel(problems.length, 'problem')} found
                        </Status>
                      )}
                    </span>
                    <span className="shrink-0 text-right leading-snug">
                      <span className="block font-semibold">{formatINR(o.totalPayable)}</span>
                      <span className="text-[0.9375rem] text-muted">{formatDateIN(o.createdAt)}</span>
                    </span>
                    <CaretRight size={18} aria-hidden="true" className="shrink-0 text-edge transition-transform group-hover:translate-x-0.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {remaining > 0 && (
          <button type="button" className="btn btn-soft mt-6" onClick={showMore}>
            Show more ({remaining} left)
          </button>
        )}
      </div>
      <OrderSheet key={openId} order={open} onClose={() => setOpenId(null)} />
    </>
  );
}

function OrderSheet({ order: o, onClose }: { order: RxOrderRecord | null; onClose: () => void }) {
  const { medicines, storeProfile, pharmacistProfile, reviewRxOrder } = useApp();
  const pharmacist = pharmacistActor(pharmacistProfile);
  const [signed, setSigned] = useState(false);
  const toast = useToast();
  const [checks, setChecks] = useState<Rule65Checklist>({
    prescriberIdentityVerified: false,
    patientIdentityVerified: false,
    rxDateWithinLimit: false,
    dosageAndQtyLegible: false,
    noSubstitutionLocked: false,
    notExcludedSchedule: false,
  });
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  if (!o) return <Sheet open={false} onClose={onClose} title="" children={null} />;

  const pending = o.verificationStatus === 'pending';
  const rx = needsRx(o);
  const problems = orderProblems(o, medicines, storeProfile.revenueDistrict);
  const list = rx ? CHECKS : CHECKS.filter((c) => c.key === 'patientIdentityVerified' || c.key === 'notExcludedSchedule');
  const ready = problems.length === 0 && pharmacist !== null && signed && list.every((c) => checks[c.key]);

  const reject = () => {
    if (reason.trim().length < 5) return setReasonError('Say why, so the customer can fix it.');
    reviewRxOrder(o.id, 'rejected', checks, reason.trim());
    toast(`${o.orderCode} rejected`);
    onClose();
  };
  const approve = () => {
    // Checks that don't apply stay unticked in the record.
    reviewRxOrder(o.id, 'approved', checks);
    toast(`${o.orderCode} approved`);
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={o.orderCode}
      footer={
        pending ? (
          rejecting ? (
            <div>
              <Field label="Why are you rejecting it?" error={reasonError}>
                {(p) => (
                  <input
                    {...p}
                    autoFocus
                    className="input"
                    maxLength={300}
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      setReasonError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && reject()}
                  />
                )}
              </Field>
              <div className="mt-3 flex gap-3">
                <button type="button" className="btn btn-danger flex-1" onClick={reject}>
                  Reject order
                </button>
                <button type="button" className="btn btn-soft" onClick={() => setRejecting(false)}>
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <button type="button" className="btn btn-primary flex-1" disabled={!ready} onClick={approve}>
                Approve
              </button>
              <button type="button" className="btn btn-danger" onClick={() => setRejecting(true)}>
                Reject
              </button>
            </div>
          )
        ) : o.verificationStatus === 'approved' ? (
          <Link href={`/print/memo?order=${encodeURIComponent(o.id)}`} className="btn btn-primary w-full">
            <Printer size={20} aria-hidden="true" /> Open cash memo
          </Link>
        ) : undefined
      }
    >
      <Status tone={ORDER_LABEL[o.verificationStatus].tone}>
        {ORDER_LABEL[o.verificationStatus].text}
        {!pending && ` by ${o.verifiedByPharmacist}`}
      </Status>
      {o.rejectionReason && <Note className="mt-3">{o.rejectionReason}</Note>}

      {problems.length > 0 && (
        <Note tone="bad" className="mt-4">
          <p className="font-semibold">{pending ? 'This order can’t be approved' : 'Problems found'}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Note>
      )}

      {rx && (
        <section className="mt-5">
          {o.rxFileDataUrl?.startsWith('data:image') ? (
            <a href={o.rxFileDataUrl} download={o.rxFileName} className="block overflow-hidden rounded-control border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.rxFileDataUrl} alt={`Prescription uploaded by ${o.patientName}`} className="max-h-96 w-full bg-tint object-contain" />
            </a>
          ) : o.rxFileDataUrl ? (
            <a href={o.rxFileDataUrl} download={o.rxFileName} className="btn btn-soft w-full">
              Download the prescription PDF
            </a>
          ) : (
            <Note>
              {o.rxFileName ? `“${o.rxFileName}” has no preview saved.` : 'No file.'} Look for the original at {storeProfile.registeredRxEmail}.
            </Note>
          )}
          <Facts
            className="mt-2"
            items={[
              ['Doctor', `${o.prescriberName}, ${o.prescriberRegNo}`],
              ['Prescription date', formatDateIN(o.rxIssueDate)],
              ['For', o.rxType === 'chronic' ? 'A long-term condition' : 'A short illness'],
            ]}
          />
        </section>
      )}

      <h3 className="heading mt-6">Medicines</h3>
      <ul className="mt-1 divide-y divide-line">
        {o.items.map((i) => (
          <li key={i.medicineId} className="flex justify-between gap-4 py-3 leading-snug">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block font-medium">
                {i.brandName} × {i.quantity}
              </span>
              <span className="block text-muted">{i.genericName}</span>
              <span className="block text-[0.9375rem] text-muted">{SCHEDULE_LABEL[i.scheduleClass]}</span>
            </span>
            <span className="font-medium">{formatINR(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
        <li className="flex justify-between gap-4 py-3 font-semibold">
          <span>Total</span>
          <span>{formatINR(o.totalPayable)}</span>
        </li>
      </ul>

      <h3 className="heading mt-5">Customer</h3>
      <Facts
        items={[
          ['Name', `${o.patientName}${o.submittedFor === 'guardian' ? ' (parent or guardian)' : ''}`],
          [
            'Phone',
            <a key="p" className="link" href={telHref(o.patientPhone)}>
              {o.patientPhone}
            </a>,
          ],
          ['Email', o.patientEmail],
          ['Address', `${o.patientAddress} (${o.deliveryDistrict})`],
          ['Consent', `${o.consentLanguage === 'hi' ? 'Hindi' : 'English'}, ${formatDateTimeIST(o.consentTimestamp)}`],
          ['Keep records until', formatDateIN(o.retentionUntil)],
        ]}
      />

      {pending && (
        <section className="mt-6">
          <h3 className="heading">Your check</h3>
          <div className="mt-1">
            {list.map((c) => (
              <Check key={c.key} checked={checks[c.key]} onChange={(v) => setChecks((prev) => ({ ...prev, [c.key]: v }))}>
                {c.label}
              </Check>
            ))}
            {pharmacist ? (
              <Check checked={signed} onChange={setSigned}>
                I am {pharmacist}, and I checked this order myself
              </Check>
            ) : (
              <Note tone="warn" className="mt-2">
                Add the pharmacist’s name and registration number first. Only a registered pharmacist can approve an order.
              </Note>
            )}
          </div>
        </section>
      )}
    </Sheet>
  );
}
