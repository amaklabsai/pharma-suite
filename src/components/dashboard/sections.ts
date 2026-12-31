import {
  ChatCircleText,
  ClockCounterClockwise,
  House,
  IdentificationCard,
  Pill,
  Prescription,
  QrCode,
  SealCheck,
  Storefront,
  UsersThree,
  type Icon,
} from '@phosphor-icons/react';
import type { PackageTier } from '@/lib/types';

export type SectionKey = 'today' | 'stock' | 'prescriptions' | 'inquiries' | 'store' | 'pharmacist' | 'qr' | 'audit' | 'activity' | 'people';

export interface Section {
  key: SectionKey;
  label: string;
  icon: Icon;
  /** Its address in a real pharmacy's dashboard. The sample keeps all of them on one page. */
  page: string;
  tier?: PackageTier;
  gate?: string;
}

/** The menu of the sample dashboard and of a real pharmacy's, so the two stay the same. */
export const SECTIONS: Section[] = [
  { key: 'today', label: 'Today', icon: House, page: '' },
  { key: 'stock', label: 'Stock', icon: Pill, page: '/stock' },
  {
    key: 'prescriptions',
    label: 'Prescriptions',
    icon: Prescription,
    page: '/orders',
    tier: 'pro',
    gate: 'Take home delivery orders with a prescription, and check each one before it leaves the store.',
  },
  {
    key: 'inquiries',
    label: 'Questions',
    icon: ChatCircleText,
    page: '/questions',
    tier: 'growth',
    gate: 'Let customers ask about a medicine or complain online, with consent recorded for you.',
  },
  { key: 'store', label: 'Store and licence', icon: Storefront, page: '/store' },
  { key: 'pharmacist', label: 'Pharmacist', icon: IdentificationCard, page: '/pharmacist' },
  { key: 'qr', label: 'Counter QR', icon: QrCode, page: '/qr' },
  {
    key: 'audit',
    label: 'Yearly audit',
    icon: SealCheck,
    page: '/audit',
    tier: 'pro',
    gate: 'Sign the yearly check for unfair design practices and publish the certificate.',
  },
  { key: 'activity', label: 'Activity', icon: ClockCounterClockwise, page: '/activity' },
];

/** Only a real pharmacy has people to let in and a page to publish. */
export const PEOPLE: Section = { key: 'people', label: 'Page and people', icon: UsersThree, page: '/people' };

/** `home` is a real pharmacy's dashboard address. The sample has none and uses the part after "#". */
export const sectionHref = (key: SectionKey, home?: string) =>
  home === undefined ? `#${key}` : `${home}${[...SECTIONS, PEOPLE].find((s) => s.key === key)!.page}`;

/** Forms mark themselves with data-dirty; leaving one asks first. */
export const okToLeave = () => !document.querySelector('[data-dirty="true"]') || window.confirm('Leave without saving your changes?');
