import { MedicineItem } from './types';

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
      m.gstRate,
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

export function parseMedicineCsv(csvText: string): { items: MedicineItem[]; errors: string[] } {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { items: [], errors: ['CSV must include a header row and at least one medicine row.'] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const errors: string[] = [];
  const items: MedicineItem[] = [];
  const now = new Date().toISOString();

  for (let idx = 1; idx < lines.length; idx++) {
    const cells = parseCsvLine(lines[idx]);
    const get = (col: string) => {
      const colIdx = headers.indexOf(col);
      return colIdx >= 0 ? cells[colIdx] ?? '' : '';
    };

    const brandName = get('brand_name');
    const genericName = get('generic_name');
    if (!brandName || !genericName) {
      errors.push(`Row ${idx + 1}: Skipped. It needs both brand_name and generic_name.`);
      continue;
    }

    const rawSchedule = get('schedule_class').toUpperCase();
    const validSchedules = ['OTC', 'H', 'H1', 'X', 'NDPS', 'E1'];
    const scheduleClass = (validSchedules.includes(rawSchedule) ? rawSchedule : 'H') as MedicineItem['scheduleClass'];

    const rawCategory = get('category');
    const validCategories = ['Prescription', 'OTC', 'Medical Device', 'Supplement', 'Ayush'];
    const category = (validCategories.includes(rawCategory) ? rawCategory : scheduleClass === 'OTC' ? 'OTC' : 'Prescription') as MedicineItem['category'];

    const rawStatus = get('stock_status');
    const stockStatus = (['in_stock', 'low_stock', 'out_of_stock'].includes(rawStatus)
      ? rawStatus
      : 'in_stock') as MedicineItem['stockStatus'];

    const mrp = Number(get('mrp')) || 0;
    const sellingPrice = Number(get('selling_price')) || mrp;
    const priorPrice30d = Number(get('prior_price_30d')) || mrp;
    const ptr = Number(get('ptr')) || 0;
    const ptc = Number(get('ptc')) || sellingPrice;
    const dpcoRaw = get('dpco_ceiling_price');
    const isPregabalin = /pregabalin/i.test(genericName) || /pregabalin/i.test(brandName);
    const origin = get('country_of_origin') || 'India';
    // Excel rewrites dates as DD/MM/YYYY on Indian computers.
    const rawBestBefore = get('best_before_date').replace(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/, (_, d, m, y) => `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    const bestBeforeDate = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(rawBestBefore) ? rawBestBefore : '';
    if (rawBestBefore && !bestBeforeDate) {
      errors.push(`Row ${idx + 1}: Best-before date "${rawBestBefore}" must look like 2028-03-31 or 31/03/2028. Imported without it.`);
    }

    items.push({
      id: `csv-${Date.now()}-${idx}`,
      skuCode: get('sku_code') || `CSV-${idx}`,
      brandName,
      genericName,
      manufacturer: get('manufacturer'),
      dosageForm: get('dosage_form') || 'Tablet',
      strength: get('strength'),
      packSize: get('pack_size'),
      category,
      scheduleClass: isPregabalin ? 'H1' : scheduleClass,
      isBannedFdc: false,
      isAlcoholGt12PctGt30ml: false,
      isPregabalin,
      stockStatus,
      quantityAvailable: Math.max(0, Number(get('quantity_available')) || 0),
      mrp,
      priorPrice30d,
      sellingPrice,
      ptr,
      ptc,
      dpcoCeilingPrice: dpcoRaw ? Number(dpcoRaw) : null,
      // A blank cell is not a claim that the drug is tax-free.
      gstRate: get('gst_rate') !== '' && Number(get('gst_rate')) === 0 ? 0 : 5,
      hsnCode: category === 'Medical Device' ? '9018' : '3004',
      netQuantityLmpc: get('net_quantity_lmpc'),
      unitSalePrice: '',
      countryOfOrigin: origin,
      isImported: origin.toLowerCase() !== 'india',
      importerDetails: '',
      bestBeforeDate,
      returnShippingCost: 0,
      description: get('description'),
      warningNote: '',
      updatedAt: now,
    });
  }

  return { items, errors };
}
