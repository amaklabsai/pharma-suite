import type { PharmacistDetails, StoreDetails } from './details';
import type { PharmacistProfile, StoreProfile } from './types';

export const NOT_PROVIDED = 'Not provided';

export interface Gap {
  /** What the owner still has to give us, in words that fit a list. */
  label: string;
  /** Dashboard section where it is added. */
  to: 'store' | 'pharmacist' | 'stock';
}

export function fullAddress(s: StoreProfile): string {
  if (!s.premisesAddress.trim()) return '';
  return [s.premisesAddress, s.revenueDistrict, `${s.stateName} ${s.pincode}`.trim()].filter(Boolean).join(', ');
}

export const isCompany = (s: Pick<StoreProfile, 'entityType'>) => s.entityType === 'pvt_ltd' || s.entityType === 'ltd';

/** Details a pharmacy must show in public. Nothing here is ever filled in for the owner. */
export function missingDetails(s: StoreDetails & { stockLastUpdatedAt: string }, p: PharmacistDetails, medicineCount: number): Gap[] {
  const gaps: Gap[] = [];
  const need = (value: string | null, label: string, to: Gap['to']) => {
    if (!value?.trim()) gaps.push({ label, to });
  };
  need(s.storeName, 'pharmacy name', 'store');
  need(s.licenceTitle, 'title on the licence', 'store');
  need(s.entityType, 'type of business', 'store');
  need(s.form20Number, 'Form 20 number', 'store');
  need(s.licenceHolderName, 'licence holder', 'store');
  need(s.premisesAddress, 'licensed address', 'store');
  need(s.revenueDistrict, 'district', 'store');
  if (isCompany(s)) {
    need(s.cinNumber, 'CIN', 'store');
    need(s.phone, 'phone', 'store');
    need(s.email, 'email', 'store');
  }
  // A Drugstore licence is the restricted kind that has no registered pharmacist.
  if (s.licenceTitle !== 'Drugstore') {
    need(p.fullName, 'pharmacist’s name', 'pharmacist');
    need(p.registrationNumber, 'pharmacist’s registration number', 'pharmacist');
    need(p.photoUrl, 'pharmacist’s photo', 'pharmacist');
  }
  if (medicineCount === 0) gaps.push({ label: 'stock list', to: 'stock' });
  else need(s.stockLastUpdatedAt, 'someone to confirm the stock list', 'stock');
  return gaps;
}

/** The consent notice must name a real person before we ask anyone for their details. */
export function contactGaps(s: StoreDetails): string[] {
  return [
    !s.grievanceOfficerName.trim() && 'name',
    !s.grievanceOfficerPhone.trim() && 'phone',
    !s.grievanceOfficerEmail.trim() && 'email',
  ].filter((v): v is string => Boolean(v));
}

/** Extra details that must be shown to a customer before a delivery order. */
export function deliveryGaps(s: StoreDetails, p: PharmacistDetails): string[] {
  return [
    !p.fullName.trim() && 'registered pharmacist',
    !s.revenueDistrict.trim() && 'district',
    !s.registeredRxEmail.trim() && 'prescription email',
    !s.returnPolicy.trim() && 'return policy',
  ].filter((v): v is string => Boolean(v));
}

/** How a pharmacist appears in the activity log and on a cash memo. Null until both details are given. */
export const pharmacistActor = (p: PharmacistProfile) =>
  p.fullName.trim() && p.registrationNumber.trim() ? `${p.fullName.trim()} (${p.registrationNumber.trim()})` : null;
