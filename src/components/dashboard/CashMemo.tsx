'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { ArrowLeft, EnvelopeSimple, Printer } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { formatDateIN, formatINR } from '@/lib/compliance';
import { NOT_PROVIDED, fullAddress } from '@/lib/disclosures';
import type { RxOrderRecord } from '@/lib/types';

const financialYear = (iso: string) => {
  const d = new Date(iso);
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${String(start).slice(2)}-${String(start + 1).slice(2)}`;
};

/** Memos are numbered in the order they were approved, restarting each April. */
function memoNumber(order: RxOrderRecord, orders: RxOrderRecord[]): string {
  const year = financialYear(order.verifiedAt!);
  const inYear = orders
    .filter((o) => o.verificationStatus === 'approved' && o.verifiedAt && financialYear(o.verifiedAt) === year)
    .sort((a, b) => a.verifiedAt!.localeCompare(b.verifiedAt!) || a.id.localeCompare(b.id));
  return `CM/${year}/${String(inYear.findIndex((o) => o.id === order.id) + 1).padStart(4, '0')}`;
}

export function CashMemo({ orderId }: { orderId: string }) {
  const { hydrated, adminAuthenticated, storeProfile: s, medicines, rxOrders } = useApp();
  const o = rxOrders.find((x) => x.id === orderId && x.verificationStatus === 'approved' && x.verifiedAt);

  if (!hydrated) return null;
  if (!adminAuthenticated || !o) {
    return (
      <section className="wrap max-w-md! py-24">
        <h1 className="title">{adminAuthenticated ? 'No cash memo for this order' : 'Sign in to see this memo'}</h1>
        <p className="mt-3 text-muted">A memo is made once the pharmacist approves an order.</p>
        <Link href="/dashboard#prescriptions" className="btn btn-primary mt-6">
          Go to prescriptions
        </Link>
      </section>
    );
  }

  const lines = o.items.map((i) => {
    const m = medicines.find((x) => x.id === i.medicineId);
    const rate = m?.gstRate ?? null;
    const amount = i.unitPrice * i.quantity;
    return { ...i, hsn: m?.hsnCode ?? '', rate, amount, tax: amount - amount / (1 + (rate ?? 0) / 100) };
  });
  const untaxed = lines.filter((l) => l.rate === null);
  if (untaxed.length > 0) {
    return (
      <section className="wrap max-w-md! py-24">
        <h1 className="title">Add the GST rate first</h1>
        <p className="mt-3 text-muted">
          The bill would show the wrong tax without it. Set the rate for {untaxed.map((l) => l.brandName).join(', ')} in Stock.
        </p>
        <Link href="/dashboard#stock" className="btn btn-primary mt-6">
          Go to stock
        </Link>
      </section>
    );
  }
  // Round each half once and take the base from the total, so the column always adds up.
  const halfTax = Math.round((lines.reduce((n, l) => n + l.tax, 0) / 2) * 100) / 100;
  const number = memoNumber(o, rxOrders);
  const mail = `mailto:${o.patientEmail}?subject=${encodeURIComponent(`Cash memo ${number} from ${s.storeName}`)}&body=${encodeURIComponent(
    `Your cash memo ${number} for order ${o.orderCode} is attached.`
  )}`;

  return (
    <div className="wrap max-w-[860px]! pb-24 pt-8 print:p-0">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard#prescriptions" className="btn btn-text -ml-2.5">
          <ArrowLeft size={18} aria-hidden="true" /> Prescriptions
        </Link>
        <div className="flex flex-wrap gap-2">
          <a href={mail} className="btn btn-soft">
            <EnvelopeSimple size={20} aria-hidden="true" /> Write email
          </a>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={20} aria-hidden="true" /> Print or save PDF
          </button>
        </div>
      </div>
      <p className="no-print mt-3 text-muted">Save it as a PDF, then attach it to the email. The law asks for the bill to go by return email.</p>

      <article className="mt-8 rounded-panel border border-line p-6 [overflow-wrap:anywhere] sm:p-10 print:mt-0 print:border-0 print:p-0">
        <div className="flex flex-wrap justify-between gap-6">
          <div className="max-w-md">
            <h1 className="title">{s.storeName}</h1>
            <p className="mt-1 text-muted">
              {fullAddress(s) || `Address: ${NOT_PROVIDED}`}
              <br />
              {[s.phone, s.email].filter(Boolean).join(', ')}
              <br />
              Licences: {[s.form20Number, s.form21Number].filter(Boolean).join(', ') || NOT_PROVIDED}
              {s.gstin && (
                <>
                  <br />
                  GSTIN {s.gstin}
                </>
              )}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="heading font-semibold">Cash memo</p>
            <p>{number}</p>
            <p>{formatDateIN(o.verifiedAt!)}</p>
            <p className="text-muted">Order {o.orderCode}</p>
          </div>
        </div>

        <div className="mt-7 grid gap-6 border-t border-line pt-5 sm:grid-cols-2 print:grid-cols-2">
          <div>
            <p className="text-muted">Customer</p>
            <p className="font-medium">{o.patientName}</p>
            <p>{o.patientAddress}</p>
          </div>
          {o.prescriberName && (
            <div>
              <p className="text-muted">Prescribed by</p>
              <p className="font-medium">{o.prescriberName}</p>
              <p>
                {o.prescriberRegNo}, {formatDateIN(o.rxIssueDate)}
              </p>
            </div>
          )}
        </div>

        <div className="mt-7 overflow-x-auto">
          <table className="w-full min-w-[560px] text-[0.9375rem]">
            <thead className="border-b border-ink text-left">
              <tr>
                <th className="py-2 pr-3 font-semibold">Medicine</th>
                <th className="px-3 py-2 font-semibold">HSN</th>
                <th className="px-3 py-2 text-right font-semibold">Qty</th>
                <th className="px-3 py-2 text-right font-semibold">MRP</th>
                <th className="px-3 py-2 text-right font-semibold">Price</th>
                <th className="px-3 py-2 text-right font-semibold">GST</th>
                <th className="py-2 pl-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.medicineId} className="border-b border-line align-top">
                  <td className="py-2.5 pr-3">
                    <span className="font-medium">{l.brandName}</span>
                    <span className="block text-muted">
                      {l.genericName}
                      {l.bestBeforeDate && `, best before ${formatDateIN(l.bestBeforeDate)}`}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">{l.hsn || '–'}</td>
                  <td className="px-3 py-2.5 text-right">{l.quantity}</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(l.unitMrp)}</td>
                  <td className="px-3 py-2.5 text-right">{formatINR(l.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right">{l.rate}%</td>
                  <td className="py-2.5 pl-3 text-right">{formatINR(l.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto mt-5 max-w-72 space-y-1.5">
          {(
            [
              ['Before tax', o.totalPayable - 2 * halfTax],
              ['CGST', halfTax],
              ['SGST', halfTax],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 text-muted">
              <dt>{k}</dt>
              <dd>{formatINR(v)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-6 border-t border-ink pt-2 text-xl font-semibold">
            <dt>Total</dt>
            <dd>{formatINR(o.totalPayable)}</dd>
          </div>
        </dl>

        <p className="mt-10 text-muted">Checked by registered pharmacist {o.verifiedByPharmacist}. Signature:</p>
      </article>
    </div>
  );
}
