import type { MedicineItem } from './types';

/** What a person can type or import. The database works out "imported" and the time of the last change. */
export const MEDICINE_COLUMNS: Record<Exclude<keyof MedicineItem, 'id' | 'isImported' | 'updatedAt'>, string> = {
  skuCode: 'sku_code',
  brandName: 'brand_name',
  genericName: 'generic_name',
  manufacturer: 'manufacturer',
  dosageForm: 'dosage_form',
  strength: 'strength',
  packSize: 'pack_size',
  category: 'category',
  scheduleClass: 'schedule_class',
  isBannedFdc: 'is_banned_fdc',
  isAlcoholGt12PctGt30ml: 'is_alcohol_gt_12_pct_gt_30ml',
  isPregabalin: 'is_pregabalin',
  stockStatus: 'stock_status',
  quantityAvailable: 'quantity_available',
  mrp: 'mrp',
  priorPrice30d: 'prior_price_30d',
  sellingPrice: 'selling_price',
  ptr: 'ptr',
  dpcoCeilingPrice: 'dpco_ceiling_price',
  gstRate: 'gst_rate',
  hsnCode: 'hsn_code',
  netQuantityLmpc: 'net_quantity_lmpc',
  unitSalePrice: 'unit_sale_price',
  countryOfOrigin: 'country_of_origin',
  importerDetails: 'importer_details',
  bestBeforeDate: 'best_before_date',
  returnShippingCost: 'return_shipping_cost',
  description: 'description',
  warningNote: 'warning_note',
};

type Key = keyof typeof MEDICINE_COLUMNS;
type Value = string | number | boolean | null;
export type MedicineRow = Record<string, Value>;

export const MEDICINE_SELECT = ['id', 'is_imported', 'updated_at', ...Object.values(MEDICINE_COLUMNS)].join(', ');

/** Kept from visitors: how many are left, what the store paid, and the mark on banned combinations, which they never see at all. */
const PRIVATE = new Set<string>(['quantity_available', 'ptr', 'is_banned_fdc']);
export const PUBLIC_MEDICINE_COLUMNS = ['id', 'is_imported', ...Object.values(MEDICINE_COLUMNS)].filter((c) => !PRIVATE.has(c));

/** The app writes "not given" as 0 for these, and the database as null. */
const ZERO_MEANS_BLANK = new Set<string>(['quantityAvailable', 'priorPrice30d', 'sellingPrice', 'ptr'] satisfies Key[]);

function toColumn(key: string, value: Value): Value {
  if (ZERO_MEANS_BLANK.has(key)) return value || null;
  if (typeof value !== 'string') return value;
  return value.trim() || (key === 'bestBeforeDate' ? null : '');
}

function toField(key: string, value: Value | undefined): Value {
  // Undefined when a visitor asked, because some columns are kept from them.
  if (value !== null && value !== undefined) return value;
  return ZERO_MEANS_BLANK.has(key) ? 0 : key === 'bestBeforeDate' ? '' : null;
}

export const toMedicine = (row: MedicineRow) =>
  ({
    id: row.id,
    isImported: row.is_imported,
    updatedAt: row.updated_at,
    ...Object.fromEntries(Object.entries(MEDICINE_COLUMNS).map(([key, column]) => [key, toField(key, row[column])])),
  }) as unknown as MedicineItem;

/** A public stock list as it travels to the browser. Naming the columns once makes a long list far smaller. */
export interface PackedStock {
  columns: string[];
  rows: Value[][];
}

export function packStock(rows: MedicineRow[]): PackedStock {
  const columns = [...PUBLIC_MEDICINE_COLUMNS, 'ptr'];
  return { columns, rows: rows.map((row) => columns.map((c) => row[c] ?? null)) };
}

export const unpackStock = ({ columns, rows }: PackedStock) => rows.map((row) => toMedicine(Object.fromEntries(columns.map((c, i) => [c, row[i]]))));

/** Only what differs from the saved medicine, so two people changing different things don't undo each other. All of it for a new one. */
export function changedColumns(next: MedicineItem, saved?: MedicineItem): MedicineRow {
  const row: MedicineRow = {};
  for (const [key, column] of Object.entries(MEDICINE_COLUMNS)) {
    const value = toColumn(key, next[key as Key]);
    if (!saved || value !== toColumn(key, saved[key as Key])) row[column] = value;
  }
  return row;
}

const RULES: [RegExp, string][] = [
  [/medicines_one_per_code/, 'Another medicine already uses this code. If you don’t see it, reload the page.'],
  [/price_within_mrp/, 'The selling price is above the MRP.'],
  [/ptr_within_mrp/, 'The PTR is above the MRP.'],
  [/price_within_ceiling/, 'The selling price is above the government ceiling price.'],
  [/discount_needs_30_day_low/, 'Add the lowest price of the last 30 days. It is needed when you sell below the MRP.'],
  [/pregabalin_is/, 'Pregabalin is Schedule H1 by law. Mark it as pregabalin and choose Schedule H1.'],
  [/violates check|out of range|overflow|too long|invalid input/, 'A value is too long, too large or not allowed. Check what you entered.'],
];

/** Puts the database's own stock rules into plain words. Null when the refusal is about something else. */
export const brokenRule = (message: string) => RULES.find(([pattern]) => pattern.test(message))?.[1] ?? null;
