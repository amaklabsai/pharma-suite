'use client';

import React from 'react';
import { StoreLink as Link } from '@/components/StoreLink';
import { useApp } from '@/components/AppProvider';
import { Facts } from '@/components/ui';
import { STATUTORY_HELPLINES, formatDateIN, getAuditStatus } from '@/lib/compliance';
import { NOT_PROVIDED } from '@/lib/disclosures';
import { telHref } from '@/lib/labels';

export function Policies() {
  const { hydrated, live, storeProfile: s, answers: forms, delivers: delivery } = useApp();
  const audit = getAuditStatus(s.darkPatternAuditState, s.darkPatternAuditCompletedAt);

  return (
    <div className="wrap max-w-3xl! pt-10 sm:pt-14">
      <h1 className="title">Privacy, returns and complaints</h1>

      <Section title="Privacy">
        <p>This website has no advertising trackers and no analytics. It does not follow you to other sites.</p>
        {forms ? (
          <>
            <p>
              We ask for personal details only when you send us a question{delivery && ' or an order'}. We use them only for that, and only after you
              agree. We do not sell them or share them for advertising.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
              <li>Questions and complaints are kept for 1 year.</li>
              {delivery && <li>Orders and prescriptions are kept for 5 years, because the law requires it.</li>}
              <li>You can ask to see, correct or delete your details, or name someone to act for you.</li>
              <li>
                You can withdraw consent at any time. <Link href="/inquiry" className="link">Use your reference number</Link>.
              </li>
              <li>For anyone under 18, a parent or guardian must send the form.</li>
              <li>If your data is ever exposed, we will tell you and the Data Protection Board without delay.</li>
            </ul>
          </>
        ) : (
          <>
            <p>There are no forms here now, so the website does not collect your personal details.</p>
            {live && (
              <p>
                If you wrote to us here before, you can{' '}
                <Link href="/inquiry" className="link">
                  withdraw your consent
                </Link>{' '}
                with your reference number.
              </p>
            )}
          </>
        )}
      </Section>

      {delivery && (
        <Section title="Delivery and returns">
          <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
            <li>We deliver only within {s.revenueDistrict}, from our licensed store.</li>
            <li>A registered pharmacist checks every order first. We never replace a prescribed medicine with another brand.</li>
            <li>Schedule H1, Schedule X and narcotic medicines are sold only at the counter.</li>
            <li>A prescription is accepted for 7 days for a short illness and 30 days for a long-term condition.</li>
            <li>The total you see includes GST. The cost of sending an item back is shown before you order.</li>
          </ul>
          <p>{s.returnPolicy}</p>
        </Section>
      )}

      <Section title="Complaints">
        <p>We confirm your complaint within 48 hours and settle it within 1 month. Privacy requests never take longer than 90 days.</p>
        <Facts
          className="border-y border-line"
          items={[
            ['Contact', [s.grievanceOfficerName, s.grievanceOfficerDesignation].filter(Boolean).join(', ') || NOT_PROVIDED],
            [
              'Phone',
              s.grievanceOfficerPhone && (
                <a key="p" className="link" href={telHref(s.grievanceOfficerPhone)}>
                  {s.grievanceOfficerPhone}
                </a>
              ),
            ],
            [
              'Email',
              s.grievanceOfficerEmail && (
                <a key="e" className="link" href={`mailto:${s.grievanceOfficerEmail}`}>
                  {s.grievanceOfficerEmail}
                </a>
              ),
            ],
            [
              'National Consumer Helpline',
              <a key="n" className="link" href={telHref(STATUTORY_HELPLINES.nchPhone)}>
                {STATUTORY_HELPLINES.nchPhone}
              </a>,
            ],
          ]}
        />
        {forms && (
          <Link href="/inquiry?topic=complaint" className="btn btn-soft">
            Make a complaint online
          </Link>
        )}
      </Section>

      {delivery && (
        <Section title="Fair practice certificate" id="audit">
          {hydrated &&
            (audit.current ? (
              <p>
                {s.storeName} checked this website against the government’s list of {audit.total} unfair design practices (dark patterns) and found none.
                Signed on {formatDateIN(audit.signedAt!)}. We repeat the check every year.
              </p>
            ) : (
              <p>Our yearly check against the government’s list of unfair design practices is in progress. The certificate appears here once it is signed.</p>
            ))}
          <p>Medicines are listed by name, or by the order you choose. Nobody can pay to appear higher.</p>
        </Section>
      )}
    </div>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-12">
      <h2 className="heading">{title}</h2>
      <div className="mt-3 space-y-4 [overflow-wrap:anywhere]">{children}</div>
    </section>
  );
}
