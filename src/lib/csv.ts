import { CATEGORIES, COLUMN_LABEL, CSV_HEADERS, SCHEDULES, STATUSES, oneOf, type ColumnMatch, type CsvColumn, type StockTable } from './stock-file.ts';
import type { MedicineCategory, MedicineItem, ScheduleClass, StockStatus } from './types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

type Cells = Partial<Record<CsvColumn, string>>;

export const toCells = (m: MedicineItem): Cells =>
  Object.fromEntries(
    Object.entries({
      sku_code: m.skuCode,
      brand_name: m.brandName,
      generic_name: m.genericName,
      manufacturer: m.manufacturer,
      dosage_form: m.dosageForm,
      strength: m.strength,
      pack_size: m.packSize,
      category: m.category,
      schedule_class: m.scheduleClass,
      stock_status: m.stockStatus,
      quantity_available: m.quantityAvailable,
      mrp: m.mrp,
      prior_price_30d: m.priorPrice30d || '',
      selling_price: m.sellingPrice || '',
      ptr: m.ptr || '',
      ptc: m.ptc || '',
      dpco_ceiling_price: m.dpcoCeilingPrice ?? '',
      gst_rate: m.gstRate ?? '',
      net_quantity_lmpc: m.netQuantityLmpc,
      country_of_origin: m.countryOfOrigin,
      best_before_date: m.bestBeforeDate,
      description: m.description,
    } satisfies Record<CsvColumn, string | number>).map(([column, value]) => [column, String(value)])
  );

export const toCsv = (rows: (string | number | null)[][]) => rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');

/** A file with our own headings, to fill in or change and bring back. */
export const stockCsv = (medicines: MedicineItem[]) => toCsv([[...CSV_HEADERS], ...medicines.map((m) => CSV_HEADERS.map((c) => toCells(m)[c] ?? ''))]);

/** The rows that were left out, with what to fix. The first column is ignored when the file comes back. */
export const leftOutCsv = (left: LeftOut[]) => toCsv([['what_to_fix', ...CSV_HEADERS], ...left.map((l) => [l.text, ...CSV_HEADERS.map((c) => l.cells[c] ?? '')])]);

/** Reads "1,250.50" or "₹45". Undefined when blank, NaN when it is not a number. */
function readNumber(cell: string): number | undefined {
  const text = cell.replace(/^(₹|rs\.?)\s*/i, '').replace(/,/g, '');
  if (text === '') return undefined;
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
}

/** The longest text the database keeps for each column. */
const MAX_LENGTH: Partial<Record<CsvColumn, number>> = {
  sku_code: 100,
  brand_name: 200,
  generic_name: 300,
  manufacturer: 200,
  dosage_form: 100,
  strength: 100,
  pack_size: 200,
  net_quantity_lmpc: 200,
  country_of_origin: 100,
  description: 1000,
};

/** False for 31 February and the like. */
function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

const emptyMedicine = (id: string, skuCode: string): MedicineItem => ({
  id,
  skuCode,
  brandName: '',
  genericName: '',
  manufacturer: '',
  dosageForm: '',
  strength: '',
  packSize: '',
  // Both are always set from the file before a row is accepted.
  category: '' as MedicineCategory,
  scheduleClass: '' as ScheduleClass,
  isBannedFdc: false,
  isAlcoholGt12PctGt30ml: false,
  isPregabalin: false,
  stockStatus: '' as StockStatus,
  quantityAvailable: 0,
  mrp: 0,
  priorPrice30d: 0,
  sellingPrice: 0,
  ptr: 0,
  ptc: 0,
  dpcoCeilingPrice: null,
  gstRate: null,
  hsnCode: '',
  netQuantityLmpc: '',
  unitSalePrice: '',
  countryOfOrigin: '',
  isImported: false,
  importerDetails: '',
  bestBeforeDate: '',
  returnShippingCost: null,
  description: '',
  warningNote: '',
  updatedAt: '',
});

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Excel rewrites dates as DD/MM/YYYY on Indian computers. A pack marked 03/28 may be used until the end of that month. */
function readDate(cell: string): string {
  const day = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(cell);
  if (day) return `${day[3]}-${day[2].padStart(2, '0')}-${day[1].padStart(2, '0')}`;
  const month = /^(\d{1,2}|[a-z]{3})[a-z]*[/ -](\d{4}|\d{2})$/i.exec(cell);
  if (!month) return cell;
  const m = /^\d/.test(month[1]) ? Number(month[1]) : MONTHS.indexOf(month[1].toLowerCase()) + 1;
  if (m < 1 || m > 12) return cell;
  const year = month[2].length === 2 ? 2000 + Number(month[2]) : Number(month[2]);
  return new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
}

export interface LeftOut {
  /** Which row, and what to fix. */
  text: string;
  cells: Cells;
}

export interface CsvResult {
  items: MedicineItem[];
  leftOut: LeftOut[];
  /** What we set differently from the file, by medicine id, so no row is changed without saying so. */
  changed: { id: string; text: string }[];
  /** Medicines on several rows, one for each batch, whose quantities were added together. */
  combined: string[];
  /** On the list now, but nowhere in the file. A row that was left out still counts as being in it. */
  absent: MedicineItem[];
}

interface Line {
  row: number;
  cells: Cells;
}

/**
 * Reads a stock file without filling anything in. A blank cell keeps what is already saved for that
 * code; on a new medicine it stays blank, or the row is left out if we can't list it safely without it.
 */
export function readStock({ headings, rows }: StockTable, match: ColumnMatch, current: MedicineItem[]): CsvResult {
  const columns = (Object.entries(match) as [CsvColumn, string][]).map(([column, heading]) => [column, headings.indexOf(heading)] as const);
  const saved = new Map(current.map((m) => [m.skuCode.toLowerCase(), m]));
  const items: MedicineItem[] = [];
  const leftOut: LeftOut[] = [];
  const changed: CsvResult['changed'] = [];
  const combined: string[] = [];
  const unread = new Set<string>();
  const now = new Date().toISOString();

  const byCode = new Map<string, Line[]>();
  for (const { number, cells: raw } of rows) {
    const cells: Cells = Object.fromEntries(columns.map(([column, at]) => [column, raw[at] ?? '']));
    if (!cells.sku_code) {
      leftOut.push({ text: `Row ${number}: Add a code. We use it to match the medicine next time.`, cells });
      if (cells.brand_name) unread.add(cells.brand_name.toLowerCase());
      continue;
    }
    const code = cells.sku_code.toLowerCase();
    byCode.set(code, [...(byCode.get(code) ?? []), { row: number, cells }]);
  }

  for (const [code, lines] of byCode) {
    const { row, cells } = oneLine(lines);
    const get = (col: CsvColumn) => cells[col] ?? '';
    const skuCode = get('sku_code');
    const existing = saved.get(code);
    const base = existing ?? emptyMedicine(`csv-${Date.now()}-${row}`, skuCode);
    const problems: string[] = [];
    for (const [col, max] of Object.entries(MAX_LENGTH) as [CsvColumn, number][])
      if (get(col).length > max) problems.push(`${COLUMN_LABEL[col].toLowerCase()} is longer than ${max} letters`);
    const number = (col: CsvColumn, label: string, before: number): number => {
      const value = readNumber(get(col));
      if (value === undefined) return before;
      if (Number.isNaN(value)) problems.push(`${label} “${get(col)}” is ${/^-\s*[\d.]+$/.test(get(col)) ? 'below zero' : 'not a number'}`);
      else if (value >= 100_000_000) problems.push(`${label} “${get(col)}” is too large`);
      return Math.round(value * 100) / 100;
    };

    const brandName = get('brand_name') || base.brandName;
    const genericName = get('generic_name') || base.genericName;
    if (!brandName) problems.push('brand name is missing');
    if (!genericName) problems.push('salt or generic name is missing');

    const isPregabalin = base.isPregabalin || /pregabalin/i.test(`${brandName} ${genericName}`);
    const rawSchedule = get('schedule_class');
    // Pregabalin is Schedule H1 by law, whatever the file says.
    const scheduleClass = isPregabalin ? 'H1' : rawSchedule ? oneOf(SCHEDULES, rawSchedule) : base.scheduleClass;
    if (!scheduleClass) problems.push(rawSchedule ? `schedule “${rawSchedule}” is not one of ${SCHEDULES.join(', ')}` : 'schedule is missing');

    const rawCategory = get('category');
    // A scheduled medicine can only be one type. Without a schedule it could be a device or a supplement, so we ask.
    const implied = scheduleClass === 'E1' ? 'Ayush' : scheduleClass && scheduleClass !== 'OTC' ? 'Prescription' : undefined;
    const category = rawCategory ? oneOf(CATEGORIES, rawCategory) : base.category || implied;
    if (!category) problems.push(rawCategory ? `category “${rawCategory}” is not one of ${CATEGORIES.join(', ')}` : 'category is missing');

    const quantity = number('quantity_available', 'quantity', base.quantityAvailable);
    if (quantity % 1 > 0) problems.push(`quantity “${get('quantity_available')}” is not a whole number`);
    const rawStatus = get('stock_status');
    const counted = get('quantity_available') !== '' ? (quantity > 0 ? 'in_stock' : 'out_of_stock') : undefined;
    const stockStatus = rawStatus ? oneOf(STATUSES, rawStatus) : (counted ?? base.stockStatus);
    if (!stockStatus) problems.push(rawStatus ? `stock status “${rawStatus}” is not one of ${STATUSES.join(', ')}` : 'stock status or quantity is missing');

    const mrp = number('mrp', 'MRP', base.mrp);
    if (mrp === 0) problems.push('MRP is missing');
    const sellingPrice = number('selling_price', 'selling price', base.sellingPrice);
    const priorPrice30d = number('prior_price_30d', '30-day price', base.priorPrice30d);
    if (sellingPrice > 0 && sellingPrice < mrp && priorPrice30d === 0) problems.push('the lowest price in the last 30 days is missing, and it is needed when you sell below MRP');
    const ptr = number('ptr', 'PTR', base.ptr);
    const ptc = number('ptc', 'PTC', base.ptc);
    const ceiling = number('dpco_ceiling_price', 'ceiling price', base.dpcoCeilingPrice ?? 0);

    const rawDate = get('best_before_date');
    const date = readDate(rawDate);
    if (rawDate && !isRealDate(date)) problems.push(`best-before date “${rawDate}” must be a real date like 31/03/2028 or 03/2028`);

    if (problems.length > 0 || !scheduleClass || !category || !stockStatus) {
      leftOut.push({ text: `Row ${row}, ${brandName || skuCode}: ${problems.join('; ')}.`, cells });
      continue;
    }

    if (isPregabalin && rawSchedule && rawSchedule.toUpperCase() !== 'H1')
      changed.push({ id: base.id, text: `${brandName}: set to Schedule H1. The file says ${rawSchedule}, but the law puts pregabalin in H1.` });

    const gst = readNumber(get('gst_rate').replace(/%$/, ''));
    const countryOfOrigin = get('country_of_origin') || base.countryOfOrigin;
    items.push({
      ...base,
      brandName,
      genericName,
      manufacturer: get('manufacturer') || base.manufacturer,
      dosageForm: get('dosage_form') || base.dosageForm,
      strength: get('strength') || base.strength,
      packSize: get('pack_size') || base.packSize,
      category,
      scheduleClass,
      isPregabalin,
      stockStatus,
      quantityAvailable: quantity,
      mrp,
      priorPrice30d,
      sellingPrice,
      ptr,
      ptc,
      dpcoCeilingPrice: ceiling > 0 ? ceiling : null,
      // Medicines are taxed at 5% or nil. Anything else is left for a person to check.
      gstRate: gst === undefined ? base.gstRate : gst === 0 || gst === 5 ? gst : null,
      netQuantityLmpc: get('net_quantity_lmpc') || base.netQuantityLmpc,
      countryOfOrigin,
      isImported: countryOfOrigin !== '' && countryOfOrigin.toLowerCase() !== 'india',
      bestBeforeDate: date || base.bestBeforeDate,
      description: get('description') || base.description,
      updatedAt: now,
    });
  }

  const absent = current.filter((m) => !byCode.has(m.skuCode.toLowerCase()) && !unread.has(m.brandName.toLowerCase()));
  return { items, leftOut, changed, combined, absent };

  /** Billing programs give each batch its own row. The total is what is on the shelf. */
  function oneLine(lines: Line[]): Line {
    const [first, ...rest] = lines;
    if (rest.length === 0) return first;
    const name = first.cells.brand_name || saved.get(first.cells.sku_code!.toLowerCase())?.brandName || first.cells.sku_code!;
    const counts = lines.map((l) => readNumber(l.cells.quantity_available ?? ''));
    const sameName = lines.every((l) => (l.cells.brand_name ?? '').toLowerCase() === (first.cells.brand_name ?? '').toLowerCase());
    if (!sameName || counts.some((n) => n === undefined || Number.isNaN(n))) {
      for (const l of rest)
        leftOut.push({ text: `Row ${l.row}, ${l.cells.brand_name || name}: The code ${l.cells.sku_code} is already used by row ${first.row}, ${name}. Only that row was read.`, cells: l.cells });
      return first;
    }
    combined.push(name);
    // An empty batch may be old, so the other details come from one that is on the shelf.
    const inStock = lines[counts.findIndex((n) => n! > 0)] ?? first;
    return { row: inStock.row, cells: { ...inStock.cells, quantity_available: String(counts.reduce((a, b) => a! + b!, 0)) } };
  }
}

/** Says which details are still blank, so nobody assumes we filled them in. */
export function blankNotes(items: MedicineItem[]): string[] {
  const without = (label: string, blank: (m: MedicineItem) => boolean) => {
    const n = items.filter(blank).length;
    return n > 0 ? [`${label}: ${n} of ${items.length}`] : [];
  };
  return [
    ...without('No selling price, so customers see “Ask us”', (m) => m.sellingPrice === 0),
    ...without('No best-before date', (m) => !m.bestBeforeDate),
    ...without('No country of origin', (m) => !m.countryOfOrigin),
    ...without('No GST rate, or one that is not 5% or 0%', (m) => m.gstRate === null),
  ];
}
