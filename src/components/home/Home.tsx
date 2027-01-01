import React from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from '@phosphor-icons/react/dist/ssr';
import { BlisterStrip } from '@/components/public/BlisterStrip';
import { Facts, Status } from '@/components/ui';
import { BUSINESS, askHref } from '@/lib/business';
import { formatINR } from '@/lib/compliance';
import { SAMPLE_SLUG } from '@/lib/data/adapter';
import { SEED_MEDICINES, SEED_PHARMACIST_PROFILE as PHARMACIST, SEED_STORE_PROFILE as STORE } from '@/lib/data/seed';
import { STOCK_LABEL, needsPrescription, telHref } from '@/lib/labels';
import type { Prices } from '@/lib/plans';
import { DraftStores } from './DraftStores';
import { Plans } from './Plans';

const STEPS = [
  ['Start free', 'Enter your email and type in the code we send you. There is no password to remember.'],
  ['Copy your details from the licence', 'Anything you leave blank shows as “Not provided”. We never fill it in for you.'],
  ['Import your stock each week', 'Use a CSV file from your billing software, or add medicines by hand. Someone at the store confirms the list by name.'],
  ['Send it for checking', 'We look at the licence details before a page first goes live. After that you can take it down and put it back whenever you like.'],
];

const QUESTIONS = [
  [
    'Does my pharmacy need a page like this?',
    'News reports say Uttar Pradesh’s drug department told every retail pharmacy to show its licence, pharmacist and weekly stock online from 1 November 2026. We haven’t found the signed order published, so ask your District Drug Inspector what applies to your store.',
  ],
  [
    'Will it keep my licence safe?',
    'Nobody can promise that. Your page shows what you enter, and keeping it correct is up to you. We look at the licence details before a page first goes live, but we are a private service, not linked to or approved by the FSDA.',
  ],
  [
    'Which stock file can I use?',
    'A CSV file. If your billing software exports Excel, open the file and save it as CSV. We check every row and show you what to fix before anything is saved.',
  ],
  ['Can customers pay on the page?', 'No. Your store calls the customer to confirm payment and delivery.'],
  [
    'What happens if I stop paying?',
    'Starter is free, so you can move to it and keep your page. Otherwise the page stays up for 30 more days, but you can’t change it. Customer questions and delivery orders close on the day a paid plan ends, and your staff can still deal with the ones already sent.',
  ],
  ['Where are the details kept?', 'In a database in Mumbai. Customer questions are deleted after a year. Orders and prescriptions are kept, because the law asks for five years.'],
];

export const HOME_FAQS = QUESTIONS.map(([question, answer]) => ({ question, answer }));

/** Medicines that need a prescription are never featured: advertising them is restricted. */
const SHELF = SEED_MEDICINES.filter((m) => !needsPrescription(m.scheduleClass) && m.stockStatus !== 'out_of_stock').slice(0, 4);

const linkStyle = 'rounded-[10px] px-3 py-2.5 font-medium text-white/90 transition-colors hover:text-white';

export function Home({ prices }: { prices: Prices }) {
  const ask = askHref('Hello, I have a question about a page for my pharmacy.');
  const { name, whatsapp, phone, email, hours } = BUSINESS;

  return (
    <>
      <header className="relative z-20 bg-blue text-white">
        <div className="wrap flex min-h-16 items-center gap-1">
          <Link href="/" className="mr-auto min-w-0 truncate py-3 text-[1.1875rem] font-bold tracking-[-0.015em]">
            {name}
          </Link>
          <nav aria-label="Main" className="-mr-3 flex items-center">
            <Link href="/free-fsda-website" className={`${linkStyle} hidden lg:block`}>
              FSDA website
            </Link>
            <a href="#how" className={`${linkStyle} hidden md:block`}>
              How it works
            </a>
            <a href="#plans" className={linkStyle}>
              Prices
            </a>
            <Link href="/blog" className={linkStyle}>
              Guides
            </Link>
            {ask && (
              <a href="#contact" className={`${linkStyle} hidden sm:block`}>
                Contact
              </a>
            )}
            <Link href="/signin" className={linkStyle}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="relative -mt-px bg-blue text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="wrap relative h-full">
              <BlisterStrip className="hero-strip" />
            </div>
          </div>
          <div className="wrap pointer-events-none relative z-10 pb-[300px] pt-8 sm:pt-12 lg:flex lg:min-h-[min(620px,calc(100dvh-64px))] lg:items-center lg:py-16">
            <div className="pointer-events-auto max-w-[620px] lg:w-1/2 lg:max-w-[560px]">
              <h1 className="hero-title">Show your licence, pharmacist and stock online</h1>
              <p className="mt-5 max-w-[34em] text-lg leading-normal text-white/90 sm:text-xl">
                A public page for pharmacies in Uttar Pradesh. Customers can check who you are and what you have before they visit. Free to start.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                  Start free
                </Link>
                <Link href={`/site/${SAMPLE_SLUG}`} className="btn bg-white/12 text-white hover:bg-white/20">
                  See a sample
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-tint py-16 sm:py-24">
          <div className="wrap grid items-start gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
            <div className="lg:sticky lg:top-12">
              <h2 className="title">What your customers see</h2>
              <p className="mt-3 max-w-[32em] text-lg text-muted">
                A medicine list they can search, your licence and your pharmacist. It works on any phone, with no app to install.
              </p>
              <Link href={`/site/${SAMPLE_SLUG}`} className="btn btn-primary mt-7">
                Open the sample page
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <p className="mt-6 text-muted">
                Or{' '}
                <Link href="/start" className="link">
                  try it with your store’s name
                </Link>
                . It stays in your browser and nobody else can see it.
              </p>
            </div>
            <div className="rounded-panel bg-white p-6 sm:p-8">
              <p className="heading font-semibold">{STORE.storeName}</p>
              <p className="mt-1 text-muted">A made-up pharmacy in {STORE.revenueDistrict}</p>
              <Facts
                className="mt-4 border-y border-line"
                items={[
                  ['Drug licence, Form 20', STORE.form20Number],
                  ['Licence holder', STORE.licenceHolderName],
                  ['Registered pharmacist', PHARMACIST.fullName],
                  ['Registration number', PHARMACIST.registrationNumber],
                ]}
              />
              <h3 className="mt-7 font-semibold">Medicines</h3>
              <ul className="mt-1 divide-y divide-line">
                {SHELF.map((m) => (
                  <li key={m.id} className="flex items-baseline justify-between gap-6 py-3">
                    <span className="min-w-0">
                      <span className="block font-medium">{m.brandName}</span>
                      <Status tone={STOCK_LABEL[m.stockStatus].tone} className="text-[0.9375rem]">
                        {STOCK_LABEL[m.stockStatus].text}
                      </Status>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">{formatINR(m.sellingPrice)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="how" className="wrap mt-20 grid gap-x-20 gap-y-8 sm:mt-28 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
          <h2 className="title">How it works</h2>
          <ol className="divide-y divide-line border-y border-line">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-6 py-6">
                <span aria-hidden="true" className="w-7 shrink-0 text-[2rem] font-semibold leading-none text-blue">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="heading">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <Plans prices={prices} />
        <DraftStores />

        <section className="wrap mt-20 grid gap-x-20 gap-y-8 sm:mt-28 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
          <h2 className="title">Questions store owners ask</h2>
          <div className="divide-y divide-line border-y border-line">
            {QUESTIONS.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus size={20} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-[62ch] pb-6 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {ask && (
          <section id="contact" className="mt-20 bg-blue py-16 text-white sm:mt-28 sm:py-20">
            <div className="wrap grid items-end gap-x-20 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
              <div>
                <h2 className="display">Get your pharmacy’s page</h2>
                <p className="mt-4 max-w-[34em] text-lg text-white/90">Start on your own with your licence and a stock file. If you get stuck or have a question, ask us.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/pharmacies/new" className="btn bg-white text-ink hover:bg-[#e9ebef]">
                    Start free
                  </Link>
                  {whatsapp && (
                    <a href={ask} className="btn bg-white/12 text-white hover:bg-white/20">
                      Ask us on WhatsApp
                    </a>
                  )}
                </div>
              </div>
              <dl className="space-y-3 text-lg">
                {phone && (
                  <div>
                    <dt className="text-white/80">Call</dt>
                    <dd>
                      <a href={telHref(phone)} className="font-semibold underline underline-offset-4">
                        {phone}
                      </a>
                      {hours && <span className="block text-white/80">{hours}</span>}
                    </dd>
                  </div>
                )}
                {email && (
                  <div>
                    <dt className="text-white/80">Email</dt>
                    <dd className="[overflow-wrap:anywhere]">
                      <a href={`mailto:${email}`} className="font-semibold underline underline-offset-4">
                        {email}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
        )}
      </main>

      <footer className={ask ? 'py-10' : 'mt-20 border-t border-line py-10 sm:mt-28'}>
        <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-muted">
          <p className="max-w-[60ch]">{name}. A private service for pharmacies, not a government website. The page is made for you, and what it says is yours to keep correct.</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/free-fsda-website" className="font-medium text-ink hover:underline">
              Free FSDA website
            </Link>
            <Link href="/pricing" className="font-medium text-ink hover:underline">
              Pricing
            </Link>
            <Link href="/blog" className="font-medium text-ink hover:underline">
              Guides
            </Link>
            <Link href="/privacy" className="font-medium text-ink hover:underline">
              Privacy
            </Link>
            <Link href="/medicine-terms" className="font-medium text-ink hover:underline">
              Medicine list terms
            </Link>
            <Link href="/signin" className="font-medium text-ink hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </footer>
    </>
  );
}
