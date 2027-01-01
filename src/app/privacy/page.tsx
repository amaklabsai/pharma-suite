import type { Metadata } from 'next';
import Link from 'next/link';
import { AdChoice } from '@/components/home/AdChoice';
import { ANSWER_DAYS } from '@/lib/ad-measure';
import { BUSINESS } from '@/lib/business';
import { telHref } from '@/lib/labels';

const { name, email, phone, metaPixel } = BUSINESS;

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: `What ${name} collects from pharmacy owners, staff and visitors, where it is kept, and how to see, correct or delete it.`,
};

/** Change this when the words below change. */
const UPDATED = '1 January 2027';

/** Say only what the app does today. A pharmacy's customers have their own notice, in ConsentNotice and Policies. */
export default function PrivacyPage() {
  return (
    <main id="main" className="wrap max-w-3xl! flex-1 py-12 sm:py-16">
      <Link href="/" className="link">
        {name}
      </Link>
      <h1 className="title mt-4">Privacy policy</h1>
      <p className="mt-3 text-lg text-muted">
        What {name} collects when you visit dawaready.com or run a pharmacy’s page here, and what you can ask us to do with it. Last changed on {UPDATED}.
      </p>

      <Section title="If you only visit">
        <p>
          We don’t ask who you are, and we use no analytics.{metaPixel && ' If you came from a Facebook or Instagram ad, we ask before telling Meta anything.'} Like any website, the companies that run ours see
          your internet address in order to send you the page.
        </p>
        <p>If you try the page with your store’s name, what you type stays in your browser. It is not sent to us.</p>
      </Section>

      <Section title="If you have an account">
        <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
          <li>Your email address, to send you sign-in codes and to know which pharmacies are yours.</li>
          <li>Your name, so your colleagues can see who changed what.</li>
          <li>What you enter about the pharmacy, its licence, its pharmacist and its stock, to make its page and to check it before it goes live.</li>
          <li>The email addresses of people you invite.</li>
          <li>A record of changes, with the name of whoever made them.</li>
        </ul>
        <p>Signing in keeps a cookie in your browser. It is needed for signing in and for nothing else.</p>
        <p>
          Once the page is live, anyone can see the details it shows, such as the licence, the pharmacist’s name and photo, and the stock list. Get the pharmacist’s agreement before you add
          their details.
        </p>
      </Section>

      <Section title="If you are a pharmacy’s customer">
        <p>
          The pharmacy decides how your details are used. We keep them for it, and its own page tells you what it does with them. Write to the pharmacy first, or to us if it doesn’t answer.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
          <li>Questions and complaints are deleted after 1 year.</li>
          <li>Delivery orders and prescriptions are kept for 5 years, because the law requires it.</li>
          <li>We note your internet address when you send a form, to stop misuse. It is deleted within about a day.</li>
        </ul>
      </Section>

      {metaPixel && (
        <Section title="Facebook and Instagram ads" id="ads">
          <p>
            We advertise on Facebook and Instagram, which belong to Meta. If you came from there, we ask whether we may tell Meta that the ad worked. Until you say yes, nothing from Meta loads.
          </p>
          <p>
            If you say yes, we tell Meta that you opened our home page, and that you started a pharmacy if you do. Meta also gets your internet address, your browser type and the page’s address, and
            keeps its own cookies in your browser. It may link this to your Facebook or Instagram account. We don’t send it your name, your email, your licence or your stock.
          </p>
          <p>We ask again after {ANSWER_DAYS} days. It never runs on a pharmacy’s page, and saying no changes nothing else here.</p>
          <AdChoice />
        </Section>
      )}

      <Section title="Who else handles it">
        <p>We don’t sell your details. These companies handle them for us:</p>
        <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
          <li>Supabase keeps the database, in Mumbai, and runs signing in.</li>
          <li>Vercel runs the website, from Mumbai.</li>
          <li>An email service delivers your sign-in codes.</li>
        </ul>
        <p>They also work outside India, so some technical records, such as internet addresses, may be handled there. If you message us on WhatsApp, Meta handles that under its own terms.</p>
        <p>We also hand over details when the law requires it.</p>
      </Section>

      <Section title="How long we keep it">
        <p>We keep your account and your pharmacy’s details for as long as you use {name}. Ask us to delete them and we will, except for records the law makes us or the pharmacy keep.</p>
      </Section>

      <Section title="What you can ask for" id="contact">
        <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
          <li>To see the details we have about you, or have them corrected or deleted.</li>
          <li>To take back something you agreed to.</li>
          <li>To name someone who can act for you if you die or can’t act yourself.</li>
        </ul>
        <p>
          Write to{' '}
          <a className="link" href={`mailto:${email}`}>
            {email}
          </a>{' '}
          or call{' '}
          <a className="link" href={telHref(phone)}>
            {phone}
          </a>
          . We answer within 90 days at the latest. If we don’t settle it, you can complain to the Data Protection Board of India.
        </p>
        <p>Accounts are for people aged 18 or over. If your details are ever exposed, we will tell you and the Board.</p>
      </Section>
    </main>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-6">
      <h2 className="heading">{title}</h2>
      <div className="mt-3 space-y-4 [overflow-wrap:anywhere]">{children}</div>
    </section>
  );
}
