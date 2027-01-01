/** Turns any CSV a billing program writes into headings and rows, and works out which heading holds which detail. */

import type { MedicineCategory, ScheduleClass, StockStatus } from './types';

export const SCHEDULES: ScheduleClass[] = ['OTC', 'H', 'H1', 'X', 'NDPS', 'E1'];
export const CATEGORIES: MedicineCategory[] = ['Prescription', 'OTC', 'Medical Device', 'Supplement', 'Ayush'];
export const STATUSES: StockStatus[] = ['in_stock', 'low_stock', 'out_of_stock'];
export const oneOf = <T extends string>(allowed: T[], cell: string) => allowed.find((a) => a.toLowerCase() === cell.toLowerCase());

export const CSV_HEADERS = [
  'sku_code',
  'brand_name',
  'generic_name',
  'manufacturer',
  'dosage_form',
  'strength',
  'pack_size',
  'category',
  'schedule_class',
  'stock_status',
  'quantity_available',
  'mrp',
  'prior_price_30d',
  'selling_price',
  'ptr',
  'dpco_ceiling_price',
  'gst_rate',
  'net_quantity_lmpc',
  'country_of_origin',
  'best_before_date',
  'description',
] as const;

export type CsvColumn = (typeof CSV_HEADERS)[number];
/** The heading in a file that holds each detail. A detail the file doesn't have is left out. */
export type ColumnMatch = Partial<Record<CsvColumn, string>>;

export const COLUMN_LABEL: Record<CsvColumn, string> = {
  sku_code: 'Code',
  brand_name: 'Medicine name',
  generic_name: 'Salt or generic name',
  manufacturer: 'Company',
  dosage_form: 'Form, such as tablet or syrup',
  strength: 'Strength',
  pack_size: 'Pack',
  category: 'Type',
  schedule_class: 'Schedule',
  stock_status: 'Stock status',
  quantity_available: 'Quantity in stock',
  mrp: 'MRP',
  prior_price_30d: 'Lowest price in the last 30 days',
  selling_price: 'Selling price',
  ptr: 'PTR',
  dpco_ceiling_price: 'Government ceiling price',
  gst_rate: 'GST rate',
  net_quantity_lmpc: 'Net quantity',
  country_of_origin: 'Country of origin',
  best_before_date: 'Best before or expiry',
  description: 'Description',
};

export interface CsvRow {
  /** Its row number in a spreadsheet. */
  number: number;
  cells: string[];
}
export interface StockTable {
  headings: string[];
  rows: CsvRow[];
}

/** Excel's "Unicode text" is UTF-16, and older Windows programs don't write UTF-8. */
export function decodeFile(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/**
 * Reads the whole file at once, because a quoted cell may hold line breaks. Empty rows are dropped.
 * A quote mark inside a cell, as in 4" bandage, is only text. Null when a quoted cell never ends, since
 * everything after it would be swallowed.
 */
function parseCsv(text: string, comma: string): CsvRow[] | null {
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let current = '';
  let inQuotes = false;
  let number = 0;
  const endCell = () => {
    cells.push(current.trim());
    current = '';
  };
  const endRow = () => {
    endCell();
    number++;
    if (cells.some(Boolean)) rows.push({ number, cells });
    cells = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"' && (next === undefined || next === comma || next === '\n')) inQuotes = false;
      else current += ch;
    } else if (ch === '"' && !current.trim()) {
      current = '';
      inQuotes = true;
    } else if (ch === comma) endCell();
    else if (ch === '\n') endRow();
    else current += ch;
  }
  if (inQuotes) return null;
  endRow();
  return rows;
}

const plain = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Other names for each heading, the surest first. Our own names always match.
 * "Rate" and "Price" are not here: they may be what the store paid.
 */
const ALSO_CALLED: ColumnAliases = {
  sku_code: ['code', 'itemcode', 'productcode', 'medicinecode', 'sku'],
  brand_name: ['itemname', 'productname', 'medicinename', 'itemdescription', 'productdescription', 'particulars', 'name', 'item', 'product', 'medicine'],
  generic_name: ['saltname', 'salt', 'generic', 'composition', 'saltcomposition', 'molecule', 'content', 'contents'],
  manufacturer: ['company', 'companyname', 'manufacturername', 'mfgby', 'mfg', 'mfr'],
  dosage_form: ['form'],
  pack_size: ['pack', 'packing'],
  category: [],
  schedule_class: ['schedule'],
  stock_status: ['status'],
  quantity_available: [
    'closingstock',
    'closingqty',
    'closingquantity',
    'closingbalance',
    'closing',
    'currentstock',
    'currentqty',
    'availableqty',
    'balanceqty',
    'balance',
    'stockqty',
    'stockquantity',
    'stock',
    'quantity',
    'qty',
  ],
  mrp: ['maximumretailprice', 'mrprs', 'mrpinr'],
  selling_price: ['saleprice', 'salerate', 'srate', 'sellingrate', 'retailprice', 'ptc', 'pricetoconsumer'],
  ptr: ['pricetoretailer'],
  gst_rate: ['gst', 'gstpercent', 'gstpercentage'],
  country_of_origin: ['country', 'origin'],
  best_before_date: ['bestbefore', 'expirydate', 'expiry', 'expdate', 'exp'],
};
type ColumnAliases = Partial<Record<CsvColumn, string[]>>;

const names = (column: CsvColumn) => [plain(column), ...(ALSO_CALLED[column] ?? [])];
const KNOWN = new Set(CSV_HEADERS.flatMap(names));

/** The headings and rows of a file, or what is wrong with it. */
export function readTable(text: string): StockTable | { error: string } {
  if (/^(PK\u0003|\u00d0\u00cf|\s*<)/.test(text)) return { error: 'This is an Excel or web file, not a CSV. Open it in Excel, choose Save As, pick CSV, then choose the new file here.' };
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replaceAll('\0', '');
  const top = clean.slice(0, 5000);
  const comma = [',', '\t', ';'].reduce((best, c) => (top.split(c).length > top.split(best).length ? c : best));
  const all = parseCsv(clean, comma);
  if (!all) return { error: 'A quote mark in the file is opened but never closed, so we can’t tell where that row ends. Save it again as CSV from your spreadsheet.' };

  // Reports often start with the shop's name and address, so the headings are the row with the most names we know.
  const known = all.slice(0, 25).map((r) => r.cells.filter((c) => KNOWN.has(plain(c))).length);
  const best = Math.max(0, ...known);
  const at = best >= 2 ? known.indexOf(best) : 0;
  const rows = all.slice(at + 1);
  if (rows.length === 0) return { error: 'The file needs a heading row and at least one medicine.' };

  const width = Math.max(all[at].cells.length, ...rows.slice(0, 200).map((r) => r.cells.length));
  const headings: string[] = [];
  for (let i = 0; i < width; i++) {
    const name = (all[at].cells[i] || `Column ${i + 1}`).replace(/\s+/g, ' ').slice(0, 80);
    let heading = name;
    for (let n = 2; headings.includes(heading); n++) heading = `${name} (${n})`;
    headings.push(heading);
  }
  return { headings, rows };
}

/** What the first few rows say under a heading. */
export function examples({ headings, rows }: StockTable, heading: string): string[] {
  const at = headings.indexOf(heading);
  const found = new Set<string>();
  for (let i = 0; i < rows.length && i < 200 && found.size < 3; i++) if (rows[i].cells[at]) found.add(rows[i].cells[at]);
  return [...found];
}

/** These hold one of a few words. Another program's "Category" or "Status" often means something else. */
const FIXED: Partial<Record<CsvColumn, string[]>> = { category: CATEGORIES, schedule_class: SCHEDULES, stock_status: STATUSES };

/** Our best guess. A person sees it before anything is read with it. */
export function guessColumns(table: StockTable): ColumnMatch {
  const { headings } = table;
  const byName = new Map([...headings].reverse().map((h) => [plain(h), h]));
  const match: ColumnMatch = {};
  for (const column of CSV_HEADERS) {
    const heading = names(column)
      .map((n) => byName.get(n))
      .find(Boolean);
    const allowed = FIXED[column];
    if (heading && (!allowed || isOurs(table) || examples(table, heading).some((cell) => oneOf(allowed, cell)))) match[column] = heading;
  }
  return match;
}

/** Our own template, which needs no matching. */
export const isOurs = ({ headings }: StockTable) => headings.some((h) => h.toLowerCase() === 'sku_code');

/** The newest earlier match whose headings are all in this file. */
export const matchedBefore = ({ headings }: StockTable, earlier: ColumnMatch[]) =>
  earlier.find((m) => m.sku_code && Object.values(m).every((h) => headings.includes(h)));
