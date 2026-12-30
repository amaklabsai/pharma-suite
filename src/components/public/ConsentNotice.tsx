'use client';

import React from 'react';
import { useApp } from '@/components/AppProvider';
import { Check, Field, Segmented } from '@/components/ui';
import type { SubmittedFor } from '@/lib/types';

type Lang = 'en' | 'hi';

const COPY = {
  en: {
    title: 'Your privacy',
    inquiry: 'We use your name, contact details and message only to answer you. We keep them for 1 year.',
    order:
      'We use your name, contact details, address and prescription only to check and deliver this order. The law asks us to keep prescription records for 5 years.',
    rights:
      'We do not sell or share your details for advertising. You can see, correct or delete them, name someone to act for you, or withdraw consent at any time, as easily as you gave it.',
    officer: 'To do that or to complain, contact',
    board: 'If we do not settle it, you can go to the Data Protection Board of India.',
    agree: 'I agree to my details being used this way',
    error: 'Tick the box to give your consent.',
  },
  hi: {
    title: 'आपकी निजता',
    inquiry: 'हम आपका नाम, संपर्क विवरण और संदेश केवल आपको उत्तर देने के लिए उपयोग करते हैं। इन्हें 1 वर्ष तक रखते हैं।',
    order:
      'हम आपका नाम, संपर्क विवरण, पता और पर्चा केवल इस ऑर्डर की जाँच और डिलीवरी के लिए उपयोग करते हैं। कानून के अनुसार पर्चे का रिकॉर्ड 5 वर्ष तक रखना होता है।',
    rights:
      'हम विज्ञापन के लिए आपका विवरण न बेचते हैं, न साझा करते हैं। आप कभी भी अपना विवरण देख, सुधार या हटवा सकते हैं, अपनी ओर से किसी को नामित कर सकते हैं, या सहमति उतनी ही आसानी से वापस ले सकते हैं।',
    officer: 'इसके लिए या शिकायत के लिए संपर्क करें:',
    board: 'समाधान न होने पर आप भारतीय डेटा संरक्षण बोर्ड जा सकते हैं।',
    agree: 'मैं अपने विवरण के इस उपयोग के लिए सहमति देता/देती हूँ',
    error: 'सहमति देने के लिए बॉक्स पर टिक करें।',
  },
} as const;

export function ConsentNotice({
  kind,
  lang,
  onLang,
  checked,
  onChange,
  invalid,
}: {
  kind: 'inquiry' | 'order';
  lang: Lang;
  onLang: (lang: Lang) => void;
  checked: boolean;
  onChange: (checked: boolean) => void;
  invalid?: boolean;
}) {
  const { storeProfile: s } = useApp();
  const t = COPY[lang];
  return (
    <section aria-label={t.title} lang={lang} className="rounded-panel bg-tint p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading">{t.title}</h2>
        <Segmented<Lang>
          label="Notice language"
          value={lang}
          onChange={onLang}
          options={[
            { value: 'en', label: 'English' },
            { value: 'hi', label: <span lang="hi">हिन्दी</span> },
          ]}
          className="ring-1 ring-line"
        />
      </div>
      <div className="mt-3 space-y-2.5">
        <p>{t[kind]}</p>
        <p>{t.rights}</p>
        <p className="[overflow-wrap:anywhere]">
          {t.officer} {s.grievanceOfficerName},{' '}
          <a className="link" href={`mailto:${s.grievanceOfficerEmail}`}>
            {s.grievanceOfficerEmail}
          </a>
          . {t.board}
        </p>
        <p className="text-[0.9375rem] text-muted" lang="en">
          Need this notice in another Indian language? Call {s.phone || s.grievanceOfficerPhone} before you send the form.
        </p>
      </div>
      <Check className="mt-2 font-medium" checked={checked} onChange={onChange} error={invalid ? t.error : undefined}>
        {t.agree}
      </Check>
    </section>
  );
}

/** DPDP s. 9: under-18s need a parent or guardian to submit for them. */
export function SubmittedForField({ value, onChange }: { value: SubmittedFor; onChange: (value: SubmittedFor) => void }) {
  return (
    <Field label="Who is this for?" hint={value === 'guardian' ? 'Enter your own name and contact details below, not the child’s.' : undefined}>
      {(p) => (
        <select {...p} className="input" value={value} onChange={(e) => onChange(e.target.value as SubmittedFor)}>
          <option value="self">Me, and I am 18 or older</option>
          <option value="guardian">A child, and I am the parent or guardian</option>
        </select>
      )}
    </Field>
  );
}
