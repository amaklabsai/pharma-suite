'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { reportVisit, saveAnswer, shouldAsk } from '@/lib/ad-measure';

const COPY = {
  en: {
    title: 'May we tell Meta its ad worked?',
    text: 'You came here from Facebook or Instagram. If you agree, Meta learns that you opened this page and if you start a pharmacy. We don’t send it your email, your licence or your stock.',
    more: 'Read more',
    yes: 'Yes, you may',
    no: 'No, don’t',
    other: 'हिन्दी',
  },
  hi: {
    title: 'क्या हम Meta को बता सकते हैं कि उसका विज्ञापन काम आया?',
    text: 'आप Facebook या Instagram से यहाँ आए हैं। आप सहमत हों, तो Meta को पता चलेगा कि आपने यह पेज खोला और फ़ार्मेसी शुरू की या नहीं। हम उसे आपका ईमेल, लाइसेंस या स्टॉक नहीं भेजते।',
    more: 'और पढ़ें',
    yes: 'हाँ, बता सकते हैं',
    no: 'नहीं',
    other: 'English',
  },
} as const;

/** Asks only people who came from Facebook or Instagram. Both answers look alike on purpose, and the page works the same after either. */
export function AdNotice() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const t = COPY[lang];

  useEffect(() => {
    setOpen(shouldAsk());
    // For someone who agreed earlier. Does nothing otherwise.
    reportVisit();
  }, []);

  const answer = (choice: 'yes' | 'no') => {
    setOpen(false);
    if (saveAnswer(choice) && choice === 'yes') reportVisit();
  };

  if (!open) return null;
  return (
    <section aria-labelledby="ad-notice" lang={lang} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-ink shadow-[0_-8px_30px_rgb(21_24_30/0.12)]">
      <div className="wrap grid items-center gap-x-12 gap-y-4 py-5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h2 id="ad-notice" className="font-semibold">
            {t.title}
          </h2>
          <p className="mt-1 max-w-[70ch] text-[0.9375rem] leading-snug text-muted">
            {t.text}{' '}
            <Link href="/privacy#ads" className="link">
              {t.more}
            </Link>
            <button type="button" lang={lang === 'en' ? 'hi' : 'en'} className="link ml-3" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>
              {t.other}
            </button>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-soft" onClick={() => answer('no')}>
            {t.no}
          </button>
          <button type="button" className="btn btn-soft" onClick={() => answer('yes')}>
            {t.yes}
          </button>
        </div>
      </div>
    </section>
  );
}
