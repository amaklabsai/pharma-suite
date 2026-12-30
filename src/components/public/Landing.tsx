'use client';

import React, { useMemo, useState } from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { MapPin, Phone, Plus } from '@phosphor-icons/react';
import { useApp } from '@/components/AppProvider';
import { PharmacistPhoto } from '@/components/PharmacistPhoto';
import { Facts } from '@/components/ui';
import { countLabel, formatDateIN, isPublicItem, validateMedicineItem } from '@/lib/compliance';
import { NOT_PROVIDED, fullAddress } from '@/lib/disclosures';
import { callOrVisit, freshnessText, needsPrescription, telHref } from '@/lib/labels';
import type { MedicineItem } from '@/lib/types';
import { BlisterStrip } from './BlisterStrip';
import { HeroSearch } from './HeroSearch';
import { MedicineRow } from './MedicineFinder';
import { MedicineSheet } from './MedicineSheet';

export function Landing() {
  const { hydrated, storeProfile: s, pharmacistProfile: p, medicines, answers, delivers } = useApp();
  const [selected, setSelected] = useState<MedicineItem | null>(null);

  const address = fullAddress(s);
  const listed = useMemo(() => medicines.filter(isPublicItem), [medicines]);
  // Prescription medicines are never featured, only found by searching: advertising them is restricted.
  const shelf = useMemo(
    () =>
      listed
        .filter(
          (m) =>
            !needsPrescription(m.scheduleClass) &&
            m.stockStatus === 'in_stock' &&
            m.sellingPrice > 0 &&
            !validateMedicineItem(m).some((i) => i.severity === 'error')
        )
        .slice(0, 4),
    [listed]
  );

  const questions: [string, React.ReactNode][] = [
    [
      'Do I need a prescription?',
      delivers
        ? 'For anything marked with a red line, yes. Bring it to the counter, or add a photo or PDF when you order. For home delivery, the prescription can be up to 7 days old for a short illness and 30 days for a long-term condition.'
        : 'For anything marked with a red line, yes. Bring it with you to the counter.',
    ],
    ...(delivers
      ? ([
          [
            'Which medicines can’t be delivered?',
            'Some medicines may only be sold in person, such as strong sleeping tablets and certain antibiotics. The medicine’s page tells you before you order. Bring the prescription to the counter for those.',
          ],
          ['When do I pay?', 'Not when you order. We call you after the pharmacist approves it and agree payment and delivery then.'],
          ['What if something is wrong with my order?', s.returnPolicy],
        ] as [string, React.ReactNode][])
      : []),
    [
      'What if my medicine isn’t on the list?',
      answers ? (
        <>
          <Link href="/inquiry" className="link">
            Send us the name and strength
          </Link>{' '}
          or {callOrVisit(s.phone)}. We will check the shelf and tell you.
        </>
      ) : (
        `${s.phone ? `Call ${s.phone}` : 'Come to the counter'} with the name and strength. We will check the shelf and tell you.`
      ),
    ],
  ];

  return (
    <>
      <section className="relative bg-blue text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="wrap relative h-full">
            <BlisterStrip className="hero-strip" />
          </div>
        </div>
        <div className="wrap relative z-10 pb-[270px] pt-12 sm:pt-16 lg:flex lg:min-h-[min(720px,calc(100dvh-64px))] lg:items-center lg:py-20 pointer-events-none">
          <div className="pointer-events-auto max-w-[620px] lg:max-w-[560px] lg:w-1/2">
            <h1 className="hero-title">Know it’s in stock before you leave home</h1>
            <p className="mt-5 max-w-[34em] text-lg leading-normal text-white/90 [overflow-wrap:anywhere] sm:text-xl">
              Search the shelves at {s.storeName}
              {s.revenueDistrict && ` in ${s.revenueDistrict}`}. See the price, then come in
              {delivers ? ' or have it delivered' : answers ? ' or ask us a question' : s.phone ? ' or call' : ''}.
            </p>
            <div className="mt-8">
              <HeroSearch onOpen={setSelected} />
            </div>
            <p className="mt-4 min-h-6 text-white/90">
              {hydrated && listed.length > 0 && `${countLabel(listed.length, 'medicine')} listed. ${freshnessText(s.stockLastUpdatedAt).updated}.`}
            </p>
          </div>
        </div>
      </section>

      {shelf.length > 0 && (
        <section className="wrap mt-20 sm:mt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h2 className="title">On the shelf, no prescription needed</h2>
              <p className="mt-2 text-lg text-muted">Real stock and prices from the counter.</p>
            </div>
            <Link href="/medicines" className="btn btn-soft">
              See every medicine
            </Link>
          </div>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {shelf.map((m) => (
              <MedicineRow key={m.id} medicine={m} trade={false} onOpen={() => setSelected(m)} />
            ))}
          </ul>
        </section>
      )}

      {delivers && (
        <section className="mt-20 bg-tint py-16 sm:mt-28 sm:py-24">
          <div className="wrap grid gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
            <div>
              <h2 className="title [overflow-wrap:anywhere]">Home delivery in {s.revenueDistrict}</h2>
              <p className="mt-3 max-w-md text-lg text-muted">
                A person checks every order. Nothing is approved automatically, and nothing leaves the store until it is.
              </p>
              <Link href="/order" className="btn btn-primary mt-7">
                Start an order
              </Link>
            </div>
            <ol className="divide-y divide-[#d9dde3] border-y border-[#d9dde3]">
              {[
                ['Choose your medicines', 'Add a photo or PDF of the prescription if one is needed.'],
                ['The pharmacist checks it', 'We match the medicine, the dose and the date, then call you to agree payment.'],
                ['We bring it to you', `Anywhere within ${s.revenueDistrict} district, with a bill.`],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-6 py-6">
                  <span aria-hidden="true" className="w-7 shrink-0 text-[2rem] font-semibold leading-none text-blue">
                    {i + 1}
                  </span>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h3 className="heading">{title}</h3>
                    <p className="mt-1 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section id="pharmacy" className="wrap mt-20 sm:mt-28">
        <h2 className="title">Licence and pharmacist</h2>
        <div className="mt-8 grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
          <div>
            <div className="flex items-end gap-5">
              <PharmacistPhoto name={p.fullName} photoUrl={p.photoUrl} className="w-28 sm:w-32" />
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="text-muted">Registered pharmacist</p>
                <h3 className="heading">{p.fullName || (s.licenceTitle === 'Drugstore' ? 'None. This licence does not have one.' : NOT_PROVIDED)}</h3>
                <p>{p.qualification}</p>
              </div>
            </div>
            <Facts
              className="mt-5 border-y border-line"
              items={[
                ['Registration number', p.registrationNumber || (s.licenceTitle !== 'Drugstore' && NOT_PROVIDED)],
                ['Registered with', p.registrationNumber && p.councilName],
                ['Valid until', p.registrationValidUpto && formatDateIN(p.registrationValidUpto)],
                ['On duty', p.dutyHours],
              ]}
            />
          </div>
          <div>
            <h3 className="heading">{s.storeName}</h3>
            <p className="text-muted">{s.licenceTitle || 'Title on the licence: not provided'}</p>
            <Facts
              className="mt-4 border-y border-line"
              items={[
                ['Drug licence, Form 20', s.form20Number || NOT_PROVIDED],
                ['Drug licence, Form 21', s.form21Number || NOT_PROVIDED],
                ['Licence holder', s.licenceHolderName || NOT_PROVIDED],
                ['Issued by', s.licensingAuthority],
                ['Licensed premises', address || NOT_PROVIDED],
                ['GSTIN', s.gstin],
                ['FSSAI number', s.fssaiNumber],
              ]}
            />
          </div>
        </div>
      </section>

      <section className="wrap mt-20 grid gap-x-20 gap-y-8 sm:mt-28 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
        <h2 className="title">Common questions</h2>
        <div className="divide-y divide-line border-y border-line">
          {questions.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <Plus size={20} aria-hidden="true" className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-[62ch] pb-6 text-muted [overflow-wrap:anywhere]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="visit" className="wrap mt-20 sm:mt-28">
        <div className="grid items-end gap-x-16 gap-y-8 rounded-[28px] bg-ink px-6 py-10 text-white sm:px-12 sm:py-14 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h2 className="title">Come to the counter</h2>
            <p className="mt-4 max-w-xl text-lg text-white/90">{address || 'The pharmacy has not added its address yet.'}</p>
            {s.operatingHours && <p className="mt-1 text-lg text-white/90">{s.operatingHours}</p>}
            <p className="mt-4 text-white/75">Ask at the counter to see the Form V price list.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.storeName}, ${address}`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn bg-white text-ink hover:bg-[#e9ebef]"
              >
                <MapPin size={20} aria-hidden="true" />
                Get directions
              </a>
            )}
            {s.phone && (
              <a href={telHref(s.phone)} className="btn bg-white/12 text-white hover:bg-white/20">
                <Phone size={20} aria-hidden="true" />
                {s.phone}
              </a>
            )}
          </div>
        </div>
      </section>

      <MedicineSheet medicine={selected} onClose={() => setSelected(null)} />
    </>
  );
}
