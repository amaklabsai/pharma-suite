import type { BlogPost } from '../types';

export const post: BlogPost = {
  slug: 'free-online-page-medical-store-uttar-pradesh',
  title: 'How to Create a Free Online Page for a Medical Store in Uttar Pradesh',
  metaTitle: 'Free Online Page for UP Medical Stores | Setup Guide',
  metaDescription:
    'Step-by-step guide to creating a free ₹0 online disclosure page for a UP medical store: licence details, pharmacist photo, weekly CSV stock, and counter QR.',
  lang: 'en',
  publishedAt: '2027-01-02',
  updatedAt: '2027-01-02',
  author: {
    name: 'DawaReady Editorial Team',
    role: 'Pharmacy Compliance & Product',
  },
  category: 'Getting Started',
  primaryKeyword: 'free online page medical store Uttar Pradesh',
  secondaryKeywords: [
    'create pharmacy website free UP',
    'DawaReady Starter plan free',
    'medical store website without coding India',
    'UP chemist online disclosure page',
    'pharmacy counter QR website setup',
  ],
  readingMinutes: 7,
  tldr: 'A medical store owner in Uttar Pradesh can publish a free ₹0 online disclosure page in about 20 minutes using DawaReady’s Starter plan—no coding, no domain fees, and no credit card needed. You enter your Form 20/21 licence and registered pharmacist details verbatim, upload a weekly CSV stock list, submit for initial check, and print a bilingual Hindi and English counter QR sign. DawaReady is a private software service, not affiliated with UP FSDA.',
  definitionHeading: 'What Is a Free Pharmacy Disclosure Page?',
  definitionSentence:
    'A free pharmacy disclosure page is a mobile-friendly, tracker-free public web page hosted at a permanent URL that displays a medical store’s drug licence numbers, premises address, registered pharmacist identity, and weekly-updated medicine stock list without online checkout or advertising.',
  sections: [
    {
      heading: 'Why Many UP Chemists Choose a Simple Page Over a Custom Website',
      paragraphs: [
        'Hiring a local web agency to build a custom WordPress website for a single medical store typically costs ₹8,000 to ₹25,000 upfront, plus annual hosting, domain renewals, SSL certificates, and paid changes every time a pharmacist joins or stock shifts. Worse, generic website templates often ship with hidden contact forms, Google Analytics, cookie popups, or stock photos that create unnecessary privacy and advertising obligations.',
        'Following news reports around UP FSDA circular FSDA/OC/2026-27/3208 (effective 1 November 2026), many independent chemists in Lucknow, Kanpur, Varanasi, Agra, Prayagraj, Noida, and smaller district towns simply want a clean, permanent link customers can open on any phone—no app download required. Remember that the signed circular PDF is not publicly posted on fsdaup.gov.in, so you should verify exact local requirements with your District Drug Inspector before relying on any checklist.',
        'Using a dedicated disclosure-only Starter plan solves the practical problem without overbuilding. On DawaReady (https://dawaready.com), Starter is permanently free at ₹0 for a single licensed premises, stores data in a Mumbai database, includes no third-party advertising trackers, and does not collect online payments on the page.',
      ],
    },
    {
      heading: 'How Setting Up a Free Page Works Step by Step',
      paragraphs: [
        'You do not need an IT team or a desktop computer—though exporting a CSV stock list from your billing software is fastest on the store PC. Here is the exact flow from account creation to printing your counter sign:',
      ],
      subSections: [
        {
          heading: 'Step 1: Start Free With Email Verification',
          paragraphs: [
            'Visit DawaReady and choose Start Free. Enter your email address and type in the verification code sent to your inbox. There is no password to remember and no payment card requested on the Starter tier.',
            'If you want to preview how your store name looks first, you can try the browser-only preview option—nothing you type there is visible to anyone else until you publish a real store.',
          ],
        },
        {
          heading: 'Step 2: Copy Your Details Verbatim From the Licence',
          paragraphs: [
            'Keep your physical Form 20 and Form 21 licences (plus Form 20F if applicable) in front of you along with the appointed pharmacist’s UP State Pharmacy Council registration certificate. Copy the exact store name, signboard category (“Pharmacy”, “Chemists and Druggists”, or “Drugstore”), legal licence holder name, and complete premises address.',
            'Any field you leave blank displays honestly as “Not provided”—DawaReady never guesses or invents licence numbers for you. Upload a plain, non-promotional passport-style identification photo of the registered pharmacist in line with PPR 2015 Reg. 12.1.',
          ],
        },
        {
          heading: 'Step 3: Import Your Weekly Stock List via CSV',
          paragraphs: [
            'Export your medicine list as a CSV file from your billing software (or save an Excel sheet as CSV), then upload it in the dashboard. DawaReady checks every row before anything is saved—catching missing salt names, invalid dates, non-numeric MRPs, banned fixed-dose combinations, and Schedule H1 drugs such as Pregabalin (G.S.R. 377(E)).',
            'If you have no CSV ready on day one, you can add medicines manually and upload a CSV later. Each week, someone at your store confirms the updated list by name so the public page shows an accurate last-updated date.',
          ],
        },
        {
          heading: 'Step 4: Initial Check, Going Live, and Printing Your Counter QR',
          paragraphs: [
            'Before a pharmacy page goes live for the first time, DawaReady checks the entered licence details against basic completeness rules—this is a private quality check, not UP FSDA approval or a guarantee of inspection outcomes. Once live, you control whether the page stays visible or is taken down temporarily.',
            'Next, open Counter QR in your dashboard. Once mandatory store fields are complete, you can print the A4 bilingual Hindi and English standee featuring your permanent QR code, Form 20/21 numbers, pharmacist name, PvPI helpline (1800-180-3024), and MANAS helpline (1933).',
          ],
        },
      ],
    },
    {
      heading: 'What Is Included Free vs What Needs a Paid Plan',
      paragraphs: [
        'Independent medical stores rarely need full online checkout just to satisfy disclosure needs or help local callers check stock. Comparing your store’s actual workflow against each option prevents paying for features you will not use.',
      ],
      table: {
        headers: ['Feature', 'DawaReady Starter (₹0)', 'Growth / Pro (Optional Paid)', 'Custom Agency Website'],
        rows: [
          ['Upfront & Monthly Cost', '₹0 free', 'Monthly or yearly per premises', '₹8,000–₹25,000 + hosting'],
          ['Form 20/21 & Pharmacist Display', 'Included (PPR 12.1 plain photo)', 'Included', 'Manual HTML updates'],
          ['Weekly CSV Stock Upload', 'Included, row-by-row check', 'Included + history & sign-off', 'Usually extra plugin/dev cost'],
          ['Counter QR Sign (Hindi + English)', 'Included (A4 print-ready)', 'Included', 'Design separately'],
          ['Customer Inquiries / Complaints', 'Not on pure disclosure tier', 'Included (Growth & Pro)', 'Needs SPDI/DPDP privacy setup'],
          ['Same-District Rx Delivery Requests', 'No', 'Included (Pro, pharmacist gate)', 'High legal & dev burden'],
          ['Online Payment Collection', 'No', 'No (store confirms by call)', 'Payment gateway KYC + fees'],
          ['Third-Party Ad / Analytics Trackers', 'None', 'None', 'Often added by default'],
        ],
      },
    },
    {
      heading: 'Documents to Keep Ready Before You Start',
      paragraphs: [
        'Gathering these six items on your counter saves back-and-forth during setup and prevents typos in public disclosures:',
      ],
      bullets: [
        'Valid Form 20 (general retail) and Form 21 (Schedule C/C1) drug licence copies—plus Form 20F if holding Schedule X.',
        'Exact legal licence holder name (proprietor, partnership, LLP, or company name) and complete licensed premises address.',
        'Registered pharmacist’s full name, UP State Pharmacy Council (or applicable SPC) registration number, and a plain neutral-background ID photograph.',
        'A recent CSV stock export from your billing program (or Excel saved as CSV) showing medicine names, generic salts, schedules, MRP, and stock availability.',
        'An active email inbox accessible on your phone or counter PC for passwordless sign-in codes.',
        'Access to a basic black-and-white or colour printer for the A4 bilingual counter QR standee.',
      ],
    },
    {
      heading: 'Mistakes That Slow Down Setup or Hurt Trust',
      paragraphs: [
        'Store owners often finish 90% of their page quickly and stall on small details. Watch out for these avoidable issues:',
      ],
      bullets: [
        'Uploading a .xlsx Excel file directly instead of saving it as CSV—always choose “Save As -> CSV (Comma delimited)”.',
        'Listing a store under “Pharmacy” when the licence and signboard actually say “Chemists and Druggists” or “Drugstore”.',
        'Leaving the “last updated” stock check undone for weeks—customers lose trust when listed medicines are unavailable at the counter.',
        'Writing cure claims, “100% safe” notes, or “Up to 60% off” banners inside medicine descriptions—these conflict with DMR Act 1954 and Consumer Protection Act rules.',
        'Forgetting to laminate or place the printed QR sign at eye level next to the billing tray where customers actually wait.',
      ],
    },
  ],
  faqs: [
    {
      question: 'Is the DawaReady Starter plan really free with no hidden expiry?',
      answer:
        'Yes. The Starter disclosure plan is ₹0 with no credit card required and no trial countdown. It covers your drug licence, registered pharmacist, searchable weekly CSV stock list, and printable Hindi and English counter QR sign. Optional paid plans exist only if you add inquiries or delivery requests.',
    },
    {
      question: 'Do I need to buy a domain name or hosting to get a pharmacy page?',
      answer:
        'No. Your pharmacy receives a permanent web address under dawaready.com that works on any mobile phone without installing an app. Keeping that address stable means the QR code printed on your billing counter continues working reliably without paying separate domain or hosting renewals.',
    },
    {
      question: 'Can customers pay online through my free pharmacy page?',
      answer:
        'No. DawaReady does not collect online payments on any plan, including Starter, Growth, and Pro. Starter is strictly a public disclosure and stock-lookup page. On optional Pro plans for same-district delivery requests, your store calls the customer directly to confirm payment and delivery.',
    },
    {
      question: 'Where is my pharmacy and stock data stored?',
      answer:
        'DawaReady stores pharmacy data in a database located in Mumbai, India. On the disclosure-only Starter plan, there are no customer lead forms and no advertising trackers. On paid tiers, customer questions are deleted after one year, while orders and prescriptions are retained five years as required by law.',
    },
    {
      question: 'Does creating a free page guarantee I will pass a UP FSDA inspection?',
      answer:
        'No. No private software company can guarantee inspection outcomes or licence safety. DawaReady is an independent private service, not affiliated with or approved by UP FSDA. Your page displays what you enter, and you should confirm exact local requirements with your District Drug Inspector.',
    },
  ],
  relatedSlugs: [
    'up-fsda-pharmacy-website-requirements-2026',
    'weekly-medicine-stock-list-csv-guide',
    'pharmacy-billing-counter-qr-code-guide',
  ],
  ctaHeading: 'Create Your Free ₹0 Medical Store Page Today',
  ctaBody:
    'Start with your email, Form 20/21 licence, registered pharmacist photo, and a CSV stock file. DawaReady is a private software service (not affiliated with UP FSDA) with permanent QR URLs, Mumbai data storage, and no online payment collection.',
};
