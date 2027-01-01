'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import { saveBlogPostAction, type SaveBlogInput } from '@/app/admin/blog/actions';
import { Check, Field, Note, Status, cx, focusFirstError, useToast } from '@/components/ui';
import type { CmsBlogRecord } from '@/lib/blog/store';
import type { BlogFaq, BlogSection } from '@/lib/blog/types';

export interface RelatedSlugOption {
  slug: string;
  title: string;
  lang: 'en' | 'hi';
}

interface SectionDraft {
  id: string;
  heading: string;
  paragraphsText: string;
  bulletsText: string;
  tableText: string;
  subSections?: BlogSection['subSections'];
}

interface FaqDraft {
  id: string;
  question: string;
  answer: string;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function tableToText(table?: BlogSection['table']): string {
  if (!table || table.headers.length === 0) return '';
  const lines = [table.headers.join(' | '), ...table.rows.map((row) => row.join(' | '))];
  return lines.join('\n');
}

function parseTableText(text: string): BlogSection['table'] | undefined {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return undefined;

  const parseLine = (line: string) => {
    const cleaned = line.replace(/^\|/, '').replace(/\|$/, '');
    return cleaned.split('|').map((cell) => cell.trim());
  };

  const headers = parseLine(lines[0]).filter((cell, _, arr) => arr.length > 1 || cell.length > 0);
  if (headers.length === 0) return undefined;

  const rows = lines
    .slice(1)
    .map(parseLine)
    // Skip markdown separator rows like --- | ---
    .filter((cells) => !cells.every((c) => /^:?-{2,}:?$/.test(c)))
    .filter((cells) => cells.some((c) => c.length > 0));

  return { headers, rows };
}

function parseParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function parseBullets(text: string): string[] | undefined {
  const items = text
    .split('\n')
    .map((b) => b.trim().replace(/^[-*•]\s+/, ''))
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

let draftCounter = 0;
const nextId = (prefix: string) => `${prefix}-${++draftCounter}`;

function toSectionDraft(section?: BlogSection): SectionDraft {
  return {
    id: nextId('sec'),
    heading: section?.heading ?? '',
    paragraphsText: section?.paragraphs?.join('\n\n') ?? '',
    bulletsText: section?.bullets?.join('\n') ?? '',
    tableText: tableToText(section?.table),
    subSections: section?.subSections,
  };
}

function toFaqDraft(faq?: BlogFaq): FaqDraft {
  return {
    id: nextId('faq'),
    question: faq?.question ?? '',
    answer: faq?.answer ?? '',
  };
}

export function BlogEditor({
  mode,
  initial,
  availableSlugs,
}: {
  mode: 'new' | 'edit';
  initial?: CmsBlogRecord;
  availableSlugs: RelatedSlugOption[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [title, setTitle] = useState(initial?.title ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [lang, setLang] = useState<'en' | 'hi'>(initial?.lang ?? 'en');
  const [category, setCategory] = useState(initial?.category ?? 'Guides');
  const [readingMinutes, setReadingMinutes] = useState(String(initial?.readingMinutes ?? 6));
  const [authorName, setAuthorName] = useState(initial?.author.name ?? 'DawaReady Editorial');
  const [authorRole, setAuthorRole] = useState(initial?.author.role ?? 'Pharmacy Compliance Team');

  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription ?? '');
  const [primaryKeyword, setPrimaryKeyword] = useState(initial?.primaryKeyword ?? '');
  const [secondaryKeywordsText, setSecondaryKeywordsText] = useState(
    initial?.secondaryKeywords?.join(', ') ?? ''
  );

  const [tldr, setTldr] = useState(initial?.tldr ?? '');
  const [definitionHeading, setDefinitionHeading] = useState(initial?.definitionHeading ?? '');
  const [definitionSentence, setDefinitionSentence] = useState(initial?.definitionSentence ?? '');

  const [sections, setSections] = useState<SectionDraft[]>(() =>
    initial?.sections && initial.sections.length > 0
      ? initial.sections.map((s) => toSectionDraft(s))
      : [toSectionDraft()]
  );

  const [faqs, setFaqs] = useState<FaqDraft[]>(() => {
    if (initial?.faqs && initial.faqs.length > 0) {
      return initial.faqs.map((f) => toFaqDraft(f));
    }
    return mode === 'new' ? Array.from({ length: 5 }, () => toFaqDraft()) : [toFaqDraft()];
  });

  const [relatedSlugs, setRelatedSlugs] = useState<string[]>(initial?.relatedSlugs ?? []);
  const [ctaHeading, setCtaHeading] = useState(
    initial?.ctaHeading ?? 'Ready to put your pharmacy online?'
  );
  const [ctaBody, setCtaBody] = useState(
    initial?.ctaBody ?? 'Get a compliant, licence-verified store page with DawaReady in minutes.'
  );

  const [currentStatus, setCurrentStatus] = useState<'draft' | 'published'>(
    initial?.status ?? 'draft'
  );
  const [savedSlug, setSavedSlug] = useState<string | undefined>(
    mode === 'edit' ? initial?.slug : undefined
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [savingStatus, setSavingStatus] = useState<'draft' | 'published' | null>(null);

  const relatedCandidates = useMemo(
    () => availableSlugs.filter((opt) => opt.slug !== slug.trim() && opt.slug !== initial?.slug),
    [availableSlugs, slug, initial?.slug]
  );

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (errors.title) setErrors((e) => ({ ...e, title: '' }));
    if (mode === 'new' && !slugTouched) {
      setSlug(slugify(value));
      if (errors.slug) setErrors((e) => ({ ...e, slug: '' }));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    setSlug(value);
    if (errors.slug) setErrors((e) => ({ ...e, slug: '' }));
  };

  const updateSection = (id: string, patch: Partial<SectionDraft>) => {
    setSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeSection = (id: string) => {
    setSections((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev));
  };

  const updateFaq = (id: string, patch: Partial<FaqDraft>) => {
    setFaqs((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeFaq = (id: string) => {
    setFaqs((prev) => (prev.length > 1 ? prev.filter((f) => f.id !== id) : prev));
  };

  const toggleRelated = (targetSlug: string, checked: boolean) => {
    setRelatedSlugs((prev) => {
      if (checked) return prev.includes(targetSlug) ? prev : [...prev, targetSlug];
      return prev.filter((s) => s !== targetSlug);
    });
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const cleanSlug = slug.trim().toLowerCase();
    if (!title.trim()) next.title = 'Enter a post title.';
    if (!cleanSlug) {
      next.slug = 'Enter a URL slug.';
    } else if (!SLUG_RE.test(cleanSlug)) {
      next.slug = 'Use lowercase letters, numbers, and hyphens only (e.g. gst-rules-for-pharmacies).';
    }
    if (!metaTitle.trim()) next.metaTitle = 'Enter a meta title for search results.';
    if (!metaDescription.trim()) next.metaDescription = 'Enter a meta description for search results.';
    const mins = Number(readingMinutes);
    if (!Number.isFinite(mins) || mins < 1) {
      next.readingMinutes = 'Enter reading time in minutes (at least 1).';
    }
    return next;
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setFormError('');
    setFormSuccess('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return focusFirstError();
    }

    const cleanSlug = slug.trim().toLowerCase();
    const builtSections: BlogSection[] = sections
      .filter(
        (s) =>
          s.heading.trim() ||
          s.paragraphsText.trim() ||
          s.bulletsText.trim() ||
          s.tableText.trim() ||
          (s.subSections && s.subSections.length > 0)
      )
      .map((s) => {
        const table = parseTableText(s.tableText);
        const bullets = parseBullets(s.bulletsText);
        const out: BlogSection = {
          heading: s.heading.trim(),
          paragraphs: parseParagraphs(s.paragraphsText),
        };
        if (bullets) out.bullets = bullets;
        if (table) out.table = table;
        if (s.subSections && s.subSections.length > 0) out.subSections = s.subSections;
        return out;
      });

    const builtFaqs: BlogFaq[] = faqs
      .filter((f) => f.question.trim() || f.answer.trim())
      .map((f) => ({
        question: f.question.trim(),
        answer: f.answer.trim(),
      }));

    const secondaryKeywords = secondaryKeywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const payload: SaveBlogInput = {
      originalSlug: mode === 'edit' ? initial?.slug : undefined,
      slug: cleanSlug,
      title: title.trim(),
      metaTitle: metaTitle.trim(),
      metaDescription: metaDescription.trim(),
      lang,
      category: category.trim() || 'Guides',
      authorName: authorName.trim() || 'DawaReady Editorial',
      authorRole: authorRole.trim() || 'Pharmacy Compliance Team',
      primaryKeyword: primaryKeyword.trim(),
      secondaryKeywords,
      readingMinutes: Math.max(1, Math.round(Number(readingMinutes) || 1)),
      tldr: tldr.trim(),
      definitionHeading: definitionHeading.trim(),
      definitionSentence: definitionSentence.trim(),
      sections: builtSections,
      faqs: builtFaqs,
      relatedSlugs: relatedSlugs.filter((s) => s !== cleanSlug),
      ctaHeading: ctaHeading.trim(),
      ctaBody: ctaBody.trim(),
      status: targetStatus,
    };

    setSavingStatus(targetStatus);
    try {
      const res = await saveBlogPostAction(payload);
      if (!res.ok) {
        setFormError(res.error || 'Could not save the post.');
        return;
      }
      const nextSlug = res.slug || cleanSlug;
      setCurrentStatus(targetStatus);
      setSavedSlug(nextSlug);
      const message =
        targetStatus === 'published'
          ? 'Post published and live on /blog.'
          : 'Draft saved.';
      setFormSuccess(message);
      toast(targetStatus === 'published' ? 'Post published' : 'Draft saved');

      if (mode === 'new' || nextSlug !== initial?.slug) {
        router.push(`/admin/blog/${nextSlug}`);
      } else {
        router.refresh();
      }
    } catch {
      setFormError('Could not save the post. Please try again.');
    } finally {
      setSavingStatus(null);
    }
  };

  const metaTitleLen = metaTitle.length;
  const metaDescLen = metaDescription.length;
  const isBusy = savingStatus !== null;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void handleSave(currentStatus);
      }}
      className="mt-8 space-y-10 pb-12"
    >
      {mode === 'edit' && (
        <div className="flex flex-wrap items-center gap-3">
          <Status tone={currentStatus === 'published' ? 'ok' : 'warn'}>
            {currentStatus === 'published' ? 'Published' : 'Draft'}
          </Status>
          {initial?.source === 'cms' && (
            <span className="text-[0.9375rem] text-muted">Stored in CMS</span>
          )}
          {currentStatus === 'published' && savedSlug && (
            <Link href={`/blog/${savedSlug}`} target="_blank" className="link text-[0.9375rem]">
              View live
            </Link>
          )}
        </div>
      )}

      {formError && (
        <Note tone="bad" role="alert">
          {formError}
        </Note>
      )}
      {formSuccess && (
        <Note tone="ok" role="status">
          {formSuccess}
        </Note>
      )}

      {/* Core Details */}
      <section className="space-y-6 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="heading">Post details</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">
            Core headline, URL slug, language, and author attribution.
          </p>
        </div>

        <Field label="Title" error={errors.title}>
          {(p) => (
            <input
              {...p}
              className="input"
              placeholder="e.g. How to Register a Medical Store Website in India"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Slug"
            error={errors.slug}
            hint={
              mode === 'new' && !slugTouched
                ? 'Auto-generated from title until you edit it.'
                : `Live URL: /blog/${slug.trim() || 'your-slug'}`
            }
          >
            {(p) => (
              <input
                {...p}
                className="input font-mono text-[0.9375rem]"
                placeholder="pharmacy-website-guide"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
              />
            )}
          </Field>

          <Field label="Language">
            {(p) => (
              <select
                {...p}
                className="input"
                value={lang}
                onChange={(e) => setLang(e.target.value === 'hi' ? 'hi' : 'en')}
              >
                <option value="en">English (EN)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            )}
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category">
            {(p) => (
              <input
                {...p}
                className="input"
                placeholder="Compliance, Guides, Marketing..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            )}
          </Field>

          <Field label="Reading minutes" error={errors.readingMinutes}>
            {(p) => (
              <input
                {...p}
                type="number"
                min={1}
                step={1}
                className="input"
                value={readingMinutes}
                onChange={(e) => {
                  setReadingMinutes(e.target.value);
                  if (errors.readingMinutes) setErrors((er) => ({ ...er, readingMinutes: '' }));
                }}
              />
            )}
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Author name">
            {(p) => (
              <input
                {...p}
                className="input"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
            )}
          </Field>

          <Field label="Author role">
            {(p) => (
              <input
                {...p}
                className="input"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
              />
            )}
          </Field>
        </div>
      </section>

      {/* SEO & Metadata */}
      <section className="space-y-6 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="heading">SEO &amp; Keywords</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">
            Keep meta title under 60 characters and meta description under 160 characters for clean search snippets.
          </p>
        </div>

        <Field
          label={
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span>Meta title</span>
              <span
                className={cx(
                  'text-[0.875rem] tabular-nums',
                  metaTitleLen > 60 ? 'font-semibold text-bad' : metaTitleLen > 50 ? 'text-warn' : 'text-muted'
                )}
              >
                {metaTitleLen}/60
              </span>
            </span>
          }
          error={errors.metaTitle}
        >
          {(p) => (
            <input
              {...p}
              className="input"
              value={metaTitle}
              onChange={(e) => {
                setMetaTitle(e.target.value);
                if (errors.metaTitle) setErrors((er) => ({ ...er, metaTitle: '' }));
              }}
            />
          )}
        </Field>

        <Field
          label={
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span>Meta description</span>
              <span
                className={cx(
                  'text-[0.875rem] tabular-nums',
                  metaDescLen > 160 ? 'font-semibold text-bad' : metaDescLen > 140 ? 'text-warn' : 'text-muted'
                )}
              >
                {metaDescLen}/160
              </span>
            </span>
          }
          error={errors.metaDescription}
        >
          {(p) => (
            <textarea
              {...p}
              rows={3}
              className="input min-h-[88px] resize-y"
              value={metaDescription}
              onChange={(e) => {
                setMetaDescription(e.target.value);
                if (errors.metaDescription) setErrors((er) => ({ ...er, metaDescription: '' }));
              }}
            />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Primary keyword" optional>
            {(p) => (
              <input
                {...p}
                className="input"
                placeholder="pharmacy licence verification"
                value={primaryKeyword}
                onChange={(e) => setPrimaryKeyword(e.target.value)}
              />
            )}
          </Field>

          <Field label="Secondary keywords" optional hint="Comma-separated.">
            {(p) => (
              <input
                {...p}
                className="input"
                placeholder="drug licence india, medical store online"
                value={secondaryKeywordsText}
                onChange={(e) => setSecondaryKeywordsText(e.target.value)}
              />
            )}
          </Field>
        </div>
      </section>

      {/* Answer-first Intro */}
      <section className="space-y-6 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="heading">Answer-first intro</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">
            TL;DR summary and direct definition block for featured snippets and AI answers.
          </p>
        </div>

        <Field label="TL;DR blockquote" optional>
          {(p) => (
            <textarea
              {...p}
              rows={3}
              className="input min-h-[88px] resize-y"
              placeholder="A crisp 1–2 sentence summary of the entire guide."
              value={tldr}
              onChange={(e) => setTldr(e.target.value)}
            />
          )}
        </Field>

        <Field label="Definition heading" optional hint='Usually phrased as "What Is ...?"'>
          {(p) => (
            <input
              {...p}
              className="input"
              placeholder="What Is a Verified Pharmacy Page?"
              value={definitionHeading}
              onChange={(e) => setDefinitionHeading(e.target.value)}
            />
          )}
        </Field>

        <Field label="Definition sentence" optional>
          {(p) => (
            <textarea
              {...p}
              rows={3}
              className="input min-h-[88px] resize-y"
              placeholder="Direct, standalone definition sentence."
              value={definitionSentence}
              onChange={(e) => setDefinitionSentence(e.target.value)}
            />
          )}
        </Field>
      </section>

      {/* Dynamic Sections Builder */}
      <section className="space-y-5 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="heading">Sections</h2>
            <p className="mt-1 text-[0.9375rem] text-muted">
              Add structured body sections with paragraphs, optional bullets, and optional tables.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setSections((prev) => [...prev, toSectionDraft()])}
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            Add section
          </button>
        </div>

        <div className="space-y-5">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              className="space-y-4 rounded-control border border-line bg-tint/50 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Section {idx + 1}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm px-2.5"
                    disabled={idx === 0}
                    aria-label={`Move section ${idx + 1} up`}
                    onClick={() => moveSection(idx, -1)}
                  >
                    <ArrowUp size={16} weight="bold" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm px-2.5"
                    disabled={idx === sections.length - 1}
                    aria-label={`Move section ${idx + 1} down`}
                    onClick={() => moveSection(idx, 1)}
                  >
                    <ArrowDown size={16} weight="bold" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm px-2.5"
                    disabled={sections.length <= 1}
                    aria-label={`Remove section ${idx + 1}`}
                    onClick={() => removeSection(section.id)}
                  >
                    <Trash size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <Field label="Heading">
                {(p) => (
                  <input
                    {...p}
                    className="input"
                    placeholder="Section heading (H2)"
                    value={section.heading}
                    onChange={(e) => updateSection(section.id, { heading: e.target.value })}
                  />
                )}
              </Field>

              <Field label="Paragraphs" hint="Separate paragraphs with a blank line.">
                {(p) => (
                  <textarea
                    {...p}
                    rows={4}
                    className="input min-h-[112px] resize-y"
                    value={section.paragraphsText}
                    onChange={(e) => updateSection(section.id, { paragraphsText: e.target.value })}
                  />
                )}
              </Field>

              <div className="grid gap-4 lg:grid-cols-2">
                <Field label="Bullets" optional hint="One bullet point per line.">
                  {(p) => (
                    <textarea
                      {...p}
                      rows={4}
                      className="input min-h-[104px] resize-y"
                      placeholder={'Keep licence numbers visible\nList pharmacist registration'}
                      value={section.bulletsText}
                      onChange={(e) => updateSection(section.id, { bulletsText: e.target.value })}
                    />
                  )}
                </Field>

                <Field
                  label="Table"
                  optional
                  hint="First line is headers, then rows separated by | (e.g. Col A | Col B)."
                >
                  {(p) => (
                    <textarea
                      {...p}
                      rows={4}
                      className="input min-h-[104px] resize-y font-mono text-[0.875rem]"
                      placeholder={'Requirement | Form\nRetail licence | Form 20 & 21'}
                      value={section.tableText}
                      onChange={(e) => updateSection(section.id, { tableText: e.target.value })}
                    />
                  )}
                </Field>
              </div>

              {section.subSections && section.subSections.length > 0 && (
                <Note tone="blue" className="text-[0.875rem]">
                  Preserves {section.subSections.length} nested sub-section
                  {section.subSections.length === 1 ? '' : 's'} from the existing guide when saved.
                </Note>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Builder */}
      <section className="space-y-5 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="heading">FAQs</h2>
            <p className="mt-1 text-[0.9375rem] text-muted">
              Target concise answers of 50 words or fewer for AEO/FAQ rich results.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setFaqs((prev) => [...prev, toFaqDraft()])}
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            Add FAQ
          </button>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const words = countWords(faq.answer);
            const tooLong = words > 50;
            return (
              <div
                key={faq.id}
                className="space-y-3 rounded-control border border-line bg-tint/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">FAQ {idx + 1}</span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm px-2.5"
                    disabled={faqs.length <= 1}
                    aria-label={`Remove FAQ ${idx + 1}`}
                    onClick={() => removeFaq(faq.id)}
                  >
                    <Trash size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>

                <Field label="Question">
                  {(p) => (
                    <input
                      {...p}
                      className="input"
                      placeholder="e.g. Do I need a drug licence to show medicines online?"
                      value={faq.question}
                      onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                    />
                  )}
                </Field>

                <Field
                  label={
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span>Answer</span>
                      <span
                        className={cx(
                          'text-[0.875rem] tabular-nums',
                          tooLong ? 'font-semibold text-warn' : 'text-muted'
                        )}
                      >
                        {words}/50 words{tooLong ? ' (over target)' : ''}
                      </span>
                    </span>
                  }
                >
                  {(p) => (
                    <textarea
                      {...p}
                      rows={3}
                      className={cx(
                        'input min-h-[84px] resize-y',
                        tooLong && 'border-[#d98500]'
                      )}
                      value={faq.answer}
                      onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                    />
                  )}
                </Field>
              </div>
            );
          })}
        </div>
      </section>

      {/* Related Guides */}
      <section className="space-y-4 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="heading">Related guides</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">
            Select posts to link in the &ldquo;Related guides&rdquo; block at the bottom of this article.
          </p>
        </div>

        {relatedCandidates.length === 0 ? (
          <p className="text-[0.9375rem] text-muted">No other guides available yet.</p>
        ) : (
          <div className="divide-y divide-line rounded-control border border-line px-4">
            {relatedCandidates.map((opt) => (
              <Check
                key={opt.slug}
                checked={relatedSlugs.includes(opt.slug)}
                onChange={(checked) => toggleRelated(opt.slug, checked)}
                hint={`/blog/${opt.slug} · ${opt.lang === 'hi' ? 'हिन्दी' : 'EN'}`}
              >
                <span className="font-medium">{opt.title}</span>
              </Check>
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="space-y-6 rounded-panel border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="heading">Call to action</h2>
          <p className="mt-1 text-[0.9375rem] text-muted">
            Closing prompt displayed at the end of the article.
          </p>
        </div>

        <Field label="CTA heading" optional>
          {(p) => (
            <input
              {...p}
              className="input"
              value={ctaHeading}
              onChange={(e) => setCtaHeading(e.target.value)}
            />
          )}
        </Field>

        <Field label="CTA body" optional>
          {(p) => (
            <textarea
              {...p}
              rows={3}
              className="input min-h-[84px] resize-y"
              value={ctaBody}
              onChange={(e) => setCtaBody(e.target.value)}
            />
          )}
        </Field>
      </section>

      {/* Action Bar */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line bg-white/95 px-4 py-3 shadow-[0_8px_28px_rgb(21_24_30/0.12)] backdrop-blur sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/blog" className="btn btn-text">
            Cancel
          </Link>
          {currentStatus === 'published' && savedSlug && (
            <Link href={`/blog/${savedSlug}`} target="_blank" className="btn btn-soft btn-sm">
              View live
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-soft"
            disabled={isBusy}
            aria-busy={savingStatus === 'draft'}
            onClick={() => void handleSave('draft')}
          >
            Save draft
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isBusy}
            aria-busy={savingStatus === 'published'}
            onClick={() => void handleSave('published')}
          >
            Publish
          </button>
        </div>
      </div>
    </form>
  );
}
