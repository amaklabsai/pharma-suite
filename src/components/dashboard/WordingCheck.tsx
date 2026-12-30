'use client';

import React, { useState } from 'react';
import { Field, Status } from '@/components/ui';
import { validateComplianceText } from '@/lib/compliance';
import { issueText } from '@/lib/labels';

/** Lets staff test a poster, WhatsApp message or label before they use it. */
export function WordingCheck() {
  const [text, setText] = useState('');
  const issues = [...new Set(validateComplianceText(text).map(issueText))];
  return (
    <section className="mt-16 max-w-2xl">
      <h2 className="heading">Check your wording</h2>
      <Field label="Paste a poster, offer or message before you use it" className="mt-3">
        {(p) => <textarea {...p} className="input min-h-24" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <div role="status" className="mt-3 space-y-1.5">
        {text.trim() && issues.length === 0 && <Status tone="ok">No banned wording found. This checks common phrases only.</Status>}
        {issues.map((i) => (
          <p key={i}>
            <Status tone="bad">{i}</Status>
          </p>
        ))}
      </div>
    </section>
  );
}
