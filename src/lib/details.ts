import type { PharmacistProfile, StoreProfile } from './types';

/** What an owner types in. The confirmed stock date and the signed audit are set elsewhere, never from a form. */
export type StoreDetails = Omit<StoreProfile, 'id' | 'stockLastUpdatedAt' | 'stockConfirmedBy' | 'darkPatternAuditCompletedAt' | 'darkPatternAuditState'>;
export type PharmacistDetails = Omit<PharmacistProfile, 'id'>;

export const STORE_COLUMNS: Record<keyof StoreDetails, string> = {
  storeName: 'store_name',
  licenceTitle: 'licence_title',
  entityType: 'entity_type',
  cinNumber: 'cin_number',
  gstin: 'gstin',
  fssaiNumber: 'fssai_number',
  form20Number: 'form_20_number',
  form21Number: 'form_21_number',
  licenceHolderName: 'licence_holder_name',
  licensingAuthority: 'licensing_authority',
  premisesAddress: 'premises_address',
  revenueDistrict: 'revenue_district',
  stateName: 'state_name',
  pincode: 'pincode',
  phone: 'phone',
  fax: 'fax',
  email: 'email',
  registeredRxEmail: 'registered_rx_email',
  operatingHours: 'operating_hours',
  hospitalPtrPtcMode: 'hospital_ptr_ptc_mode',
  siteUrl: 'site_url',
  grievanceOfficerName: 'grievance_officer_name',
  grievanceOfficerDesignation: 'grievance_officer_designation',
  grievanceOfficerEmail: 'grievance_officer_email',
  grievanceOfficerPhone: 'grievance_officer_phone',
  nchPartnerId: 'nch_partner_id',
  returnPolicy: 'return_policy',
};

/** The photo is a file, so it is saved separately. */
export const PHARMACIST_COLUMNS: Record<Exclude<keyof PharmacistDetails, 'photoUrl'>, string> = {
  fullName: 'full_name',
  qualification: 'qualification',
  councilName: 'council_name',
  registrationNumber: 'registration_number',
  registrationValidUpto: 'registration_valid_upto',
  dutyHours: 'duty_hours',
  isInCharge: 'is_in_charge',
};

export type Row = Record<string, string | boolean | null>;

/** Only the fields given, under their database names. A blank date is null there. */
export function toRow(values: object, columns: Record<string, string>): Row {
  const row: Row = {};
  for (const [key, value] of Object.entries(values)) row[columns[key]] = columns[key] === 'registration_valid_upto' ? value || null : value;
  return row;
}

export const fromRow = (row: Row, columns: Record<string, string>) =>
  Object.fromEntries(Object.entries(columns).map(([key, column]) => [key, row[column] ?? '']));
