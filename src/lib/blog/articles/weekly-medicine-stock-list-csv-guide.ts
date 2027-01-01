import type { BlogPost } from '../types';

export const post: BlogPost = {
  slug: 'weekly-medicine-stock-list-csv-guide',
  title: 'Weekly Medicine Stock List CSV Guide for Pharmacies (Columns, Fixes & Compliance)',
  metaTitle: 'Weekly Medicine Stock List CSV Guide for Pharmacies',
  metaDescription:
    'Export, format, and upload a weekly pharmacy medicine stock CSV without errors: exact columns, Excel tips, batch combining, Pregabalin H1, and 30-day prices.',
  lang: 'en',
  publishedAt: '2027-01-02',
  updatedAt: '2027-01-02',
  author: {
    name: 'DawaReady Editorial Team',
    role: 'Pharmacy Compliance & Product',
  },
  category: 'Stock Management',
  primaryKeyword: 'weekly medicine stock list CSV guide',
  secondaryKeywords: [
    'pharmacy stock CSV format India',
    'upload medicine stock billing software CSV',
    'UP FSDA weekly stock update',
    'Pregabalin Schedule H1 CSV',
    'Excel to CSV pharmacy inventory',
  ],
  readingMinutes: 8,
  tldr: 'To publish a reliable weekly medicine stock list online, export your billing software’s inventory report as a CSV file (not .xlsx), keep core columns such as SKU code, brand name, generic salt, schedule class, MRP, and quantity, and verify every row for expired dates, invalid prices, and restricted drugs before saving. Corroborated reports around UP FSDA circular FSDA/OC/2026-27/3208 (effective 1 November 2026) expect refreshes at least every 7 days; because the signed PDF is not publicly posted on fsdaup.gov.in, confirm exact local expectations with your District Drug Inspector.',
  definitionHeading: 'What Is a Weekly Medicine Stock List CSV?',
  definitionSentence:
    'A weekly medicine stock list CSV is a plain comma-separated text file exported from a pharmacy’s billing software or spreadsheet at least once every 7 days that feeds a searchable, date-stamped public medicine availability directory without manual retyping.',
  sections: [
    {
      heading: 'Why Weekly CSV Imports Beat Manual Editing',
      paragraphs: [
        'A typical neighbourhood medical store in Uttar Pradesh carries anywhere from 1,500 to 6,000 active SKUs. Updating prices, out-of-stock strips, and new batches by hand every week takes hours and introduces typos—especially in generic salt names, MRPs, and best-before dates.',
        'Using a CSV export directly from your billing program turns a weekly task into a 5-to-10-minute routine. Corroborated reports on UP FSDA directive FSDA/OC/2026-27/3208 (effective 1 November 2026) describe a searchable public stock list showing a prominent last-updated date, refreshed every 7 days. Confirm any store-specific format requirements directly with your District Drug Inspector since the signed PDF is not publicly posted on fsdaup.gov.in.',
        'On DawaReady (a private software service, not affiliated with UP FSDA), every CSV upload is checked row-by-row before anything reaches your public page. Problem rows are separated into a downloadable “what_to_fix” CSV so good rows stay safe while staff correct only the flagged entries.',
      ],
    },
    {
      heading: 'How to Prepare a Clean CSV File From Your Billing Software',
      paragraphs: [
        'Most Indian pharmacy billing programs (desktop ERP tools and Excel sheets alike) can export a closing-stock report. Following these steps prevents the most common upload rejections:',
      ],
      subSections: [
        {
          heading: '1. Save as CSV — Never Upload .xlsx or Web Files Directly',
          paragraphs: [
            'If your software exports Excel (.xlsx or .xls), open it in Microsoft Excel, LibreOffice Calc, or Google Sheets, choose File → Save As, and pick CSV (Comma delimited). DawaReady automatically handles UTF-8, UTF-16LE (Excel Unicode text), and older Windows-1252 encodings, as well as comma-, tab-, or semicolon-separated files.',
            'Many billing reports place 5 to 20 header lines at the top (shop name, address, date range). DawaReady scans the first 25 rows to locate the actual column-heading row automatically—so you rarely need to delete those banner lines by hand.',
          ],
        },
        {
          heading: '2. Map Common Column Headings and Keep Unique SKU Codes',
          paragraphs: [
            'You do not have to rename every column on day one. Common billing headings such as ItemName, Salt, Composition, MfgBy, ClosingQty, SaleRate, PTC, ExpiryDate, and MRP are recognised automatically, and once confirmed, the mapping can be reused for future uploads. Keep a stable sku_code for every medicine so next week’s import updates the existing item instead of duplicating it.',
            'If your billing report lists multiple batches of the same medicine on separate rows with the same sku_code and brand name, DawaReady combines them by summing their shelf quantities and pulling details from an in-stock batch.',
          ],
        },
        {
          heading: '3. Automatic Compliance & Safety Checks on Every Row',
          paragraphs: [
            'A plain stock upload should never accidentally publish illegal claims, expired stock, or misclassified controlled drugs. Before saving any row, check these rules (DawaReady enforces them automatically during import):',
          ],
          bullets: [
            'Schedule accuracy: Pregabalin is automatically classified as Schedule H1 (G.S.R. 377(E), Entry 51, effective 16 November 2026) even if your CSV marks it otherwise, and flagged for your review.',
            'Oral liquids >12% v/v alcohol (>30 ml packs) are transitioning into Schedule H1 (Entry 52) under G.S.R. 607(E), effective ~9 January 2027—keep these marked counter-only.',
            'Banned Fixed-Dose Combinations (Drugs & Cosmetics Act s. 26A) and expired stock (Rule 65(17)) are blocked from appearing on public orderable listings.',
            '30-day prior price rule: If selling_price is lower than MRP, include prior_price_30d (the lowest price in the last 30 days) to align with Consumer Protection (E-Commerce) Amendment Rules, 2026 (Rule 4(13), effective 1 January 2027).',
            'GST rate verification: Medicines are checked against 5% or 0% (Nil) rates; unexpected rates are left blank for manual confirmation.',
            'Real date formats: Both DD/MM/YYYY (Indian Excel format) and MM/YYYY (month-end expiry like 03/2028) are supported; impossible dates like 31/02/2027 are rejected.',
          ],
        },
      ],
    },
    {
      heading: 'Key Pharmacy Stock CSV Columns Reference',
      paragraphs: [
        'Use this table as a practical reference when setting up your weekly export template from your billing software or spreadsheet. Leave optional cells blank rather than typing guesses—blank cells on existing codes preserve previously saved values.',
      ],
      table: {
        headers: ['CSV Column Name', 'Required?', 'Accepted Aliases / Example', 'Notes & Compliance Rule'],
        rows: [
          ['sku_code', 'Yes', 'Code, ItemCode, SKU (e.g., MED-1042)', 'Unique per medicine; matches rows week to week'],
          ['brand_name', 'Yes', 'ItemName, ProductName, Particulars', 'Avoid cure claims or discount slogans in name'],
          ['generic_name', 'Yes', 'Salt, Composition, Molecule', 'Checked against banned s. 26A FDC patterns'],
          ['manufacturer', 'Hospital / Recommended', 'Company, MfgBy, Mfr', 'Needed for hospital PTR/PTC disclosure tables'],
          ['category', 'Yes (or implied)', 'Prescription, OTC, Medical Device, Supplement, Ayush', 'Implied automatically for scheduled drugs'],
          ['schedule_class', 'Yes', 'OTC, H, H1, X, NDPS, E1', 'Pregabalin forced to H1 per G.S.R. 377(E)'],
          ['quantity_available', 'Yes (or status)', 'ClosingQty, StockQty, BalanceQty', 'Whole numbers only; negative values rejected'],
          ['stock_status', 'Optional if qty set', 'in_stock, low_stock, out_of_stock', 'Auto-derived from qty when blank'],
          ['mrp', 'Yes', 'MaximumRetailPrice, MRPRs', 'Numeric; ₹ symbol and commas stripped safely'],
          ['selling_price', 'Recommended', 'SaleRate, PTC, PriceToConsumer', 'Must be <= MRP and <= DPCO ceiling price'],
          ['prior_price_30d', 'If below MRP', '30-day lowest price', 'Required when selling_price < mrp (Rule 4(13))'],
          ['ptr', 'Hospital / Optional', 'PriceToRetailer', 'Must be <= MRP; toggleable for hospital stores'],
          ['gst_rate', 'Recommended', 'GST, GSTPercent (0 or 5)', '5% standard or 0% Nil; others flagged for review'],
          ['best_before_date', 'Recommended', 'Expiry, ExpDate (DD/MM/YYYY or MM/YYYY)', 'Expired packs excluded from public list (Rule 65(17))'],
          ['net_quantity_lmpc', 'OTC / Devices', 'e.g., 100 ml, 1 unit, 10 strips', 'LM Act s. 18(2) beside retail price'],
        ],
      },
    },
    {
      heading: 'A 10-Minute Weekly Stock Refresh Routine',
      paragraphs: [
        'Consistency matters more than fancy automation. Set one fixed day and time every week—say, Monday morning before peak rush—so the 7-day freshness clock never slips:',
      ],
      bullets: [
        'Step 1 (2 min): Export the closing stock report from your billing software and Save As CSV.',
        'Step 2 (2 min): Upload the file in your DawaReady dashboard and confirm the detected column mapping (remembered after week one).',
        'Step 3 (3 min): Review the preview summary—check combined batch rows, auto-flagged Schedule H1 items, and blank-field counts (e.g., missing GST or best-before dates).',
        'Step 4 (2 min): If any rows were left out, download the “what_to_fix” CSV, fix those lines in Excel, and re-upload only those rows.',
        'Step 5 (1 min): Have the responsible store staff member confirm the updated list by name so the stock history log records who checked it and the public page updates its date.',
      ],
    },
    {
      heading: 'Common CSV Upload Errors (and How to Fix Them Quickly)',
      paragraphs: [
        'Most rejected CSV rows trace back to five spreadsheet quirks rather than software bugs:',
      ],
      bullets: [
        '“This is an Excel or web file, not a CSV”: You uploaded an .xlsx file renamed to .csv instead of saving properly via File → Save As → CSV.',
        'Unclosed quote mark error: A product description contains a stray double quote that broke the row boundary. Re-export or re-save the CSV cleanly from Excel.',
        'Missing sku_code or changed codes: Leaving codes blank or exporting temporary serial numbers (1, 2, 3…) breaks matching across weeks.',
        'Selling price below MRP without 30-day prior price: Enter the actual lowest price charged in the preceding 30 days in prior_price_30d, or leave selling_price equal to MRP/blank if quoted at the counter.',
        'Decimal or negative stock quantities: Loose-tablet decimals (e.g., 1.5 strips) or billing-adjustment negatives (-2) fail whole-number validation—round to whole saleable packs or set 0 (out_of_stock).',
        'Putting purchase rate in the MRP or selling price column: Never map a generic “Rate” column blindly—it often holds PTR or net landing cost rather than patient-facing selling price.',
      ],
    },
  ],
  faqs: [
    {
      question: 'Which file format does DawaReady accept for weekly stock uploads?',
      answer:
        'DawaReady accepts standard CSV files saved with comma, tab, or semicolon separators, in UTF-8, UTF-16LE, or Windows-1252 encoding. Do not upload .xlsx or .xls files directly—open them in Excel or Sheets first and choose Save As → CSV before uploading.',
    },
    {
      question: 'What happens if some rows in my medicine CSV have errors?',
      answer:
        'DawaReady checks every row before saving anything. Valid rows are shown in your preview, while problem rows are separated into a downloadable “what_to_fix” CSV explaining each exact issue—like a missing salt name, invalid date, or negative quantity—so nothing silently breaks your live stock list.',
    },
    {
      question: 'How does the CSV importer handle multiple batches of the same medicine?',
      answer:
        'If your billing software exports one row per batch using the same SKU code and brand name, DawaReady automatically combines those rows by adding their stock quantities together. Other details like MRP or expiry are taken from an in-stock batch so shelf counts stay accurate.',
    },
    {
      question: 'Why does the importer ask for a 30-day prior price?',
      answer:
        'Under the Consumer Protection (E-Commerce) Amendment Rules, 2026 (Rule 4(13), effective 1 January 2027), displaying a discounted price below MRP online requires showing the lowest price charged in the preceding 30 days. Enter prior_price_30d whenever selling_price is below MRP.',
    },
    {
      question: 'Do I need to list PTR and PTC columns in my retail pharmacy CSV?',
      answer:
        'Most corroborating reports restrict PTR (purchase rate) and PTC (selling rate) disclosures to hospital and in-patient pharmacies. Ordinary retail stores can keep PTR blank or toggle it off, though confirming local expectations with your District Drug Inspector is recommended.',
    },
  ],
  relatedSlugs: [
    'free-online-page-medical-store-uttar-pradesh',
    'up-fsda-pharmacy-website-requirements-2026',
    'up-medical-store-online-page-hindi-guide',
  ],
  ctaHeading: 'Upload Your Weekly CSV With Row-by-Row Error Checking',
  ctaBody:
    'Try DawaReady’s free ₹0 Starter plan to import CSV stock from your billing software, automatically flag missing fields or Schedule H1 entries, and log weekly staff sign-offs. Data is stored in Mumbai; DawaReady is a private service, not affiliated with UP FSDA.',
};
