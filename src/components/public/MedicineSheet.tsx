'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { useApp } from '@/components/AppProvider';
import { Sheet } from '@/components/Sheet';
import { Facts, Note, Status } from '@/components/ui';
import { formatDateIN, formatINR, validateMedicineItem } from '@/lib/compliance';
import { NOT_PROVIDED } from '@/lib/disclosures';
import { SCHEDULE_LABEL, STOCK_LABEL, deliveryBlock, needsPrescription, telHref } from '@/lib/labels';
import type { MedicineItem } from '@/lib/types';

export function MedicineSheet({ medicine: m, onClose }: { medicine: MedicineItem | null; onClose: () => void }) {
  const { answers, delivers, storeProfile: s } = useApp();
  if (!m) return <Sheet open={false} onClose={onClose} title="" children={null} />;

  const block = deliveryBlock(m);
  // Wording that breaks the advertising rules is kept off the public page until staff fix it.
  const wordingOk = !validateMedicineItem(m).some((i) => i.severity === 'error');
  const discounted = m.sellingPrice > 0 && m.sellingPrice < m.mrp;

  return (
    <Sheet
      open
      onClose={onClose}
      title={m.brandName}
      footer={
        (answers || s.phone) && <div className="flex flex-wrap gap-3">
          {delivers && !block && (
            <Link href={`/order?add=${encodeURIComponent(m.id)}`} className="btn btn-primary flex-1">
              Request delivery
            </Link>
          )}
          {answers && (
            <Link
              href={`/inquiry?about=${encodeURIComponent(m.brandName)}`}
              className={`btn flex-1 ${delivers && !block ? 'btn-soft' : 'btn-primary'}`}
            >
              Ask about this
            </Link>
          )}
          {!answers && s.phone && (
            <a href={telHref(s.phone)} className="btn btn-primary flex-1">
              Call {s.phone}
            </a>
          )}
        </div>
      }
    >
      <p className="text-muted [overflow-wrap:anywhere]">{m.genericName}</p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="title font-semibold">{m.sellingPrice > 0 ? formatINR(m.sellingPrice) : 'Ask for the price'}</p>
          {discounted && (
            <p className="text-[0.9375rem] text-muted">
              MRP {formatINR(m.mrp)}.{m.priorPrice30d > 0 && ` Lowest price in the last 30 days: ${formatINR(m.priorPrice30d)}`}
            </p>
          )}
        </div>
        <Status tone={STOCK_LABEL[m.stockStatus].tone}>{STOCK_LABEL[m.stockStatus].text}</Status>
      </div>

      <div className="relative mt-5 rounded-control bg-tint py-3.5 pl-5 pr-4 leading-snug">
        {needsPrescription(m.scheduleClass) && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-rx" />}
        <p className="font-medium">{SCHEDULE_LABEL[m.scheduleClass]}</p>
        {delivers && <p className="mt-0.5 text-muted">{block ?? `Can be delivered within ${s.revenueDistrict}.`}</p>}
      </div>

      {wordingOk && m.description && <p className="mt-5">{m.description}</p>}
      {wordingOk && m.warningNote && (
        <Note tone="warn" className="mt-4">
          {m.warningNote}
        </Note>
      )}

      <Facts
        className="mt-5 border-y border-line"
        items={[
          ['Pack', m.packSize],
          ['Net quantity', m.netQuantityLmpc],
          ['Unit price', m.unitSalePrice.replace(/^Rs\s*/, '₹')],
          ['Strength', m.strength],
          ['Made by', m.manufacturer],
          ['Country of origin', m.countryOfOrigin || NOT_PROVIDED],
          ['Imported by', m.importerDetails],
          ['Best before', m.bestBeforeDate ? formatDateIN(m.bestBeforeDate) : NOT_PROVIDED],
          ['MRP, all taxes included', m.mrp > 0 && formatINR(m.mrp)],
          ['Government ceiling price', m.dpcoCeilingPrice !== null && formatINR(m.dpcoCeilingPrice)],
          ['PTR (price to pharmacy)', s.hospitalPtrPtcMode && m.ptr > 0 && formatINR(m.ptr)],
          ['PTC (price to you)', s.hospitalPtrPtcMode && m.sellingPrice > 0 && formatINR(m.sellingPrice)],
          ['GST', m.gstRate === null ? '' : m.gstRate === 0 ? 'None (life-saving drug)' : `${m.gstRate}%, included`],
          ['HSN code', m.hsnCode],
          ['Cost to send it back', delivers && !block && m.returnShippingCost !== null && formatINR(m.returnShippingCost)],
          ['Item code', m.skuCode],
        ]}
      />
    </Sheet>
  );
}
