import type {
  AuditLogEntry,
  InquiryRecord,
  MedicineItem,
  RxOrderItem,
  RxOrderRecord,
} from '../types';
import type { AppStateSnapshot } from './adapter';
import type { DataMode } from './data-mode';
import {
  SEED_AUDIT_LOGS,
  SEED_INQUIRIES,
  SEED_MEDICINES,
  SEED_PHARMACIST_PROFILE,
  SEED_RX_ORDERS,
  SEED_STORE_PROFILE,
} from './seed';

/**
 * Stress fixtures: realistic or schema-backed worst cases for every rendered field.
 * Columns that are nullable in supabase/migrations arrive as `null` here, exactly as the
 * Supabase client would return them, even though the TS types say `string`.
 */
type Fixture = Omit<AppStateSnapshot, 'mode' | 'packageTier'>;

const NULL = null as unknown as string;

const LONG_NOTE =
  'Discharged this morning and the hospital pharmacy could only supply three days. The cardiologist asked us not to change the brand, and my mother cannot swallow the larger tablet, so please check the smaller strength as well. '
    .repeat(10)
    .slice(0, 2000);

const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

const medicine = (n: number, patch: Partial<MedicineItem>): MedicineItem => ({
  ...SEED_MEDICINES[n % SEED_MEDICINES.length],
  id: `wc-med-${n}`,
  ...patch,
});

const WORST_MEDICINES: MedicineItem[] = [
  medicine(1, {
    skuCode: 'KM-1001-HOSP-IMPORT-2026-REV-04',
    brandName: 'Human Mixtard 30/70 100 IU/ml Suspension for Injection FlexPen Prefilled',
    genericName:
      'Insulin Isophane/NPH Human Recombinant 70% + Insulin Human Regular Recombinant 30%, with Metacresol, Phenol and Protamine Sulphate',
    manufacturer: 'Novo Nordisk India Private Limited (imported and marketed by Abbott Healthcare Private Limited)',
    strength: '100 IU/ml (30% soluble / 70% isophane)',
    packSize: 'Box of 5 prefilled pens x 3 ml with 10 sterile single-use needles',
    category: 'Prescription',
    scheduleClass: 'H',
    mrp: 12345678.9,
    priorPrice30d: 12345678.9,
    sellingPrice: 12345678.9,
    ptr: 9876543.21,
    ptc: 12345678.9,
    dpcoCeilingPrice: null,
    countryOfOrigin: 'Democratic Republic of the Congo',
    netQuantityLmpc: NULL,
    importerDetails: NULL,
    bestBeforeDate: NULL,
    quantityAvailable: 1284,
    stockStatus: 'in_stock',
  }),
  medicine(2, {
    skuCode: 'K1',
    brandName: 'Zy',
    genericName: 'Zn',
    manufacturer: 'GSK',
    packSize: '1',
    category: 'Supplement',
    scheduleClass: 'OTC',
    mrp: 0,
    priorPrice30d: 0,
    sellingPrice: 0,
    ptr: 0,
    ptc: 0,
    netQuantityLmpc: '',
    quantityAvailable: 0,
    stockStatus: 'out_of_stock',
  }),
  medicine(3, {
    brandName: 'Methylcobalamin-Alphalipoicacid-Pyridoxine-Folicacid',
    genericName: 'Methylcobalamin/Alphalipoicacid/Pyridoxine/Folicacid/Benfotiamine',
    scheduleClass: 'E1',
    category: 'Ayush',
    stockStatus: 'low_stock',
    quantityAvailable: 1,
  }),
  medicine(4, {
    brandName: 'Pain & Fever <500 mg> "Junior" <b>Drops</b>',
    genericName: 'पैरासिटामोल बूंदें (बच्चों के लिए)',
    scheduleClass: 'X',
    description: 'Cures fever permanently with no side effects. Up to 70% off.',
    sellingPrice: 120,
    mrp: 90,
    dpcoCeilingPrice: 80,
    isBannedFdc: true,
  }),
  medicine(5, { scheduleClass: 'NDPS' }),
  medicine(6, { scheduleClass: 'H1', isPregabalin: true, genericName: 'Pregabalin 75 mg' }),
];

const orderItem = (m: MedicineItem, quantity: number): RxOrderItem => ({
  medicineId: m.id,
  skuCode: m.skuCode,
  brandName: m.brandName,
  genericName: m.genericName,
  quantity,
  unitMrp: m.mrp,
  unitPrice: m.sellingPrice,
  priorPrice30d: m.priorPrice30d,
  scheduleClass: m.scheduleClass,
  countryOfOrigin: m.countryOfOrigin,
  bestBeforeDate: m.bestBeforeDate,
  netQuantityLmpc: m.netQuantityLmpc,
});

const order = (n: number, patch: Partial<RxOrderRecord>): RxOrderRecord => ({
  ...SEED_RX_ORDERS[n % SEED_RX_ORDERS.length],
  id: `wc-ord-${n}`,
  orderCode: `KM-RX-2026-${String(n).padStart(4, '0')}`,
  ...patch,
});

const inquiry = (n: number, patch: Partial<InquiryRecord>): InquiryRecord => ({
  ...SEED_INQUIRIES[n % SEED_INQUIRIES.length],
  id: `wc-inq-${n}`,
  referenceCode: `KM-INQ-2026-${String(n).padStart(4, '0')}`,
  ...patch,
});

const log = (n: number, patch: Partial<AuditLogEntry> = {}): AuditLogEntry => ({
  ...SEED_AUDIT_LOGS[n % SEED_AUDIT_LOGS.length],
  id: `wc-log-${n}`,
  ...patch,
});

const WORST: Fixture = {
  storeProfile: {
    ...SEED_STORE_PROFILE,
    storeName: 'Shri Kashi Vishwanath Annapurna Medical Hall, Surgicals & 24-Hour Emergency Pharmacy',
    entityType: 'pvt_ltd',
    cinNumber: '',
    form20Number: 'UP/VARANASI/ZONE-II/20/RETAIL/2024-29/11482-A-RENEWAL-03',
    form21Number: 'UP/VARANASI/ZONE-II/21/SCHEDULE-C-C1/2024-29/11483-A-RENEWAL-03',
    licenceHolderName: 'Venkatanarasimharajuvaripeta Subrahmanyeswara Rao',
    licensingAuthority: 'Assistant Commissioner (Drugs), Food Safety and Drug Administration, Varanasi and Vindhyachal Divisions',
    premisesAddress:
      'Shop Nos. 14, 15 & 16-A, Lower Ground Floor, Shri Annapurna Commercial Complex, opposite Durga Kund Police Outpost, Ravindrapuri Extension Crossing',
    revenueDistrict: 'Sant Ravidas Nagar (Bhadohi)',
    phone: '+91 542 231 8472 / 8473 / 8474 (ext. 40118)',
    fax: '+91 542 231 8400',
    email: 'counter.front-desk@annapurna-medical-hall-varanasi.example.com',
    registeredRxEmail: 'prescriptions.registered@annapurna-medical-hall-varanasi.example.com',
    operatingHours: 'Mon–Sat: 12:00 AM – 11:59 PM IST; Sun & gazetted holidays: 08:00 AM – 02:00 PM IST and 04:30 PM – 10:30 PM IST',
    stockLastUpdatedAt: daysAgo(400),
    siteUrl: 'https://annapurna-medical-hall-surgicals-emergency-pharmacy-varanasi.example.com/public-disclosure',
    grievanceOfficerName: 'Christopher Alexander Montgomery III',
    grievanceOfficerDesignation: 'Data Protection, Consumer Redressal & Regulatory Liaison Officer',
    grievanceOfficerEmail: 'grievance-redressal.data-protection@annapurna-medical-hall-varanasi.example.com',
    nchPartnerId: 'NCH-CONVERGENCE-PARTNER-2026-UP-VARANASI-00418-REV-02',
    darkPatternAuditCompletedAt: null,
    darkPatternAuditState: {},
  },
  pharmacistProfile: {
    ...SEED_PHARMACIST_PROFILE,
    fullName: 'Christopher Alexander Montgomery III',
    qualification: 'D.Pharm, B.Pharm, M.Pharm (Pharmacology), Pharm.D (Post Baccalaureate), PG Diploma in Drug Regulatory Affairs',
    councilName: 'Andhra Pradesh State Pharmacy Council (reciprocal registration with Uttar Pradesh)',
    registrationNumber: 'APSPC/RECIPROCAL/UPSPC-R/2019/048219-A',
    registrationValidUpto: daysAgo(3).slice(0, 10),
    photoUrl: 'https://photos.example.test/missing-pharmacist.jpg',
  },
  medicines: WORST_MEDICINES,
  inquiries: [
    inquiry(1, {
      patientName: 'Aleksandra Wiśniewska-Kowalczyk',
      phone: '+91 98390 41287 ext. 40118',
      email: 'bartholomew.fitzgerald@northwind-industries-holdings.example.com',
      medicineQuery: LONG_NOTE,
      notes: 'PICKUP/2026-12-31/18:00/COUNTER-2/ASK-FOR-MEENAKSHI-TRIPATHI-ONLY-DO-NOT-HAND-OVER',
      status: 'new',
    }),
    inquiry(2, { patientName: 'J', medicineQuery: 'T3', notes: '', status: 'contacted' }),
    inquiry(3, { patientName: '王秀英', status: 'resolved' }),
    inquiry(4, { patientName: "Seán O'Brien-Ó Súilleabháin", status: 'withdrawn' }),
  ],
  rxOrders: [
    order(1, {
      patientName: 'Venkatanarasimharajuvaripeta Subrahmanyeswara Rao',
      patientAddress:
        'Flat 1204-B, Tower 7, Shri Annapurna Residency Phase II, behind Kabir Nagar Park, Durgakund Extension, Varanasi 221005',
      prescriberName: 'Dr. Aleksandra Wiśniewska-Kowalczyk',
      prescriberRegNo: 'UPMC/RECIPROCAL/2009/118842-04471',
      rxFileName: 'WhatsApp_Image_2026-12-27_at_18.42.17_discharge-summary-and-prescription-final-v12.jpeg',
      items: WORST_MEDICINES.map((m, i) => orderItem(m, i === 0 ? 1284 : 1)),
      totalMrp: 12345678.9 * 1284,
      totalPayable: 12345678.9 * 1284 + 40,
      deliveryDistrict: 'Sant Ravidas Nagar (Bhadohi)',
      verificationStatus: 'pending',
    }),
    order(2, { patientName: 'Jo', verificationStatus: 'rejected', rejectionReason: 'Illegible prescriber signature.', items: [] }),
    order(3, { patientName: 'Đặng Thị Ngọc Hân', verificationStatus: 'approved' }),
  ],
  auditLogs: [
    log(1, {
      actor: 'bartholomew.fitzgerald@northwind-industries-holdings.example.com',
      action: 'DARK_PATTERN_SELF_AUDIT_CERTIFICATE_RENEWAL_REMINDER',
      summary: `Updated ${WORST_MEDICINES[0].brandName} (${WORST_MEDICINES[0].skuCode}).`,
    }),
    log(2),
  ],
};

const EMPTY: Fixture = {
  storeProfile: {
    ...SEED_STORE_PROFILE,
    form21Number: '',
    nchPartnerId: '',
    siteUrl: '',
    darkPatternAuditCompletedAt: null,
    darkPatternAuditState: {},
  },
  pharmacistProfile: { ...SEED_PHARMACIST_PROFILE, fullName: '', qualification: '', dutyHours: '' },
  medicines: [],
  inquiries: [],
  rxOrders: [],
  auditLogs: [],
};

function one(): Fixture {
  return {
    storeProfile: { ...SEED_STORE_PROFILE, stockLastUpdatedAt: daysAgo(1) },
    pharmacistProfile: SEED_PHARMACIST_PROFILE,
    medicines: [medicine(4, { isBannedFdc: true, quantityAvailable: 1 })],
    inquiries: [inquiry(0, {})],
    rxOrders: [order(0, {})],
    auditLogs: [log(0)],
  };
}

function huge(): Fixture {
  const inquiryStatuses = ['new', 'contacted', 'resolved', 'withdrawn'] as const;
  const orderStatuses = ['pending', 'approved', 'rejected'] as const;
  return {
    storeProfile: SEED_STORE_PROFILE,
    pharmacistProfile: SEED_PHARMACIST_PROFILE,
    medicines: Array.from({ length: 1284 }, (_, i) => medicine(i, { skuCode: `KM-${String(i + 1).padStart(5, '0')}` })),
    inquiries: Array.from({ length: 1000 }, (_, i) => inquiry(i, { status: inquiryStatuses[i % 4] })),
    rxOrders: Array.from({ length: 1000 }, (_, i) => order(i, { verificationStatus: orderStatuses[i % 3] })),
    auditLogs: Array.from({ length: 100 }, (_, i) => log(i)),
  };
}

export function buildFixture(mode: Exclude<DataMode, 'demo'>): Fixture {
  if (mode === 'worst') return WORST;
  if (mode === 'empty') return EMPTY;
  if (mode === 'one') return one();
  return huge();
}
