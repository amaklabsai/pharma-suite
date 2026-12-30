import type { MedicineCategory, MedicineItem, ScheduleClass, StockStatus } from './types';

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
  'ptc',
  'dpco_ceiling_price',
  'gst_rate',
  'net_quantity_lmpc',
  'country_of_origin',
  'best_before_date',
  'description',
] as const;

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvTemplate(sampleRows: MedicineItem[]): string {
  const header = CSV_HEADERS.join(',');
  const rows = sampleRows.slice(0, 4).map((m) =>
    [
      m.skuCode,
      m.brandName,
      m.genericName,
      m.manufacturer,
      m.dosageForm,
      m.strength,
      m.packSize,
      m.category,
      m.scheduleClass,
      m.stockStatus,
      m.quantityAvailable,
      m.mrp,
      m.priorPrice30d,
      m.sellingPrice,
      m.ptr,
      m.ptc,
      m.dpcoCeilingPrice ?? '',
      m.gstRate ?? '',
      m.netQuantityLmpc,
      m.countryOfOrigin,
      m.bestBeforeDate,
      m.description,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const SCHEDULES: ScheduleClass[] = ['OTC', 'H', 'H1', 'X', 'NDPS', 'E1'];
const CATEGORIES: MedicineCategory[] = ['Prescription', 'OTC', 'Medical Device', 'Supplement', 'Ayush'];
const STATUSES: StockStatus[] = ['in_stock', 'low_stock', 'out_of_stock'];

const oneOf = <T extends string>(allowed: T[], cell: string) => allowed.find((a) => a.toLowerCase() === cell.toLowerCase());

/** Reads "1,250.50" or "₹45". Undefined when blank, NaN when it is not a number. */
function readNumber(cell: string): number | undefined {
  const text = cell.replace(/^(₹|rs\.?)\s*/i, '').replace(/,/g, '');
  if (text === '') return undefined;
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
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

export interface CsvResult {
  items: MedicineItem[];
  /** Rows left out, each with what to fix. */
  skipped: string[];
  /** What we set differently from the file, by medicine id, so no row is changed without saying so. */
  changed: { id: string; text: string }[];
}

/**
 * Reads a stock file without filling anything in. A blank cell keeps what is already saved for that
 * code; on a new medicine it stays blank, or the row is skipped if we can't list it safely without it.
 */
export function parseMedicineCsv(csvText: string, current: MedicineItem[]): CsvResult {
  const lines = csvText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const headers = parseCsvLine(lines[0] ?? '').map((h) => h.toLowerCase());

  if (lines.length < 2) return { items: [], skipped: ['The file needs a heading row and at least one medicine.'], changed: [] };
  if (!headers.includes('sku_code'))
    return { items: [], skipped: ['The file has no “sku_code” column. Download the template to see the column names.'], changed: [] };

  const saved = new Map(current.map((m) => [m.skuCode.toLowerCase(), m]));
  const items: MedicineItem[] = [];
  const skipped: string[] = [];
  const changed: CsvResult['changed'] = [];
  const now = new Date().toISOString();

  for (let idx = 1; idx < lines.length; idx++) {
    const cells = parseCsvLine(lines[idx]);
    const get = (col: (typeof CSV_HEADERS)[number]) => cells[headers.indexOf(col)] ?? '';
    const skuCode = get('sku_code');
    if (!skuCode) {
      skipped.push(`Row ${idx + 1}: Add a code. We use it to match the medicine next time.`);
      continue;
    }

    const existing = saved.get(skuCode.toLowerCase());
    const base = existing ?? emptyMedicine(`csv-${Date.now()}-${idx}`, skuCode);
    const problems: string[] = [];
    const number = (col: (typeof CSV_HEADERS)[number], label: string, before: number): number => {
      const value = readNumber(get(col));
      if (Number.isNaN(value)) problems.push(`${label} “${get(col)}” is not a number`);
      return value ?? before;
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
    // Excel rewrites dates as DD/MM/YYYY on Indian computers.
    const date = rawDate.replace(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/, (_, d, m, y) => `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    if (rawDate && !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date))
      problems.push(`best-before date “${rawDate}” must look like 2028-03-31 or 31/03/2028`);

    if (problems.length > 0 || !scheduleClass || !category || !stockStatus) {
      skipped.push(`Row ${idx + 1}, ${brandName || skuCode}: ${problems.join('; ')}.`);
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

  return { items, skipped, changed };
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
