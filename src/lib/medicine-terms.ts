// What a pharmacy agrees to before it gets medicine suggestions. This is the sub-licence that DawaReady's SNOMED CT
// Affiliate Licence asks for: each paragraph answers a clause of it, named beside it. Have a lawyer read any change.
import { toCsv } from './csv.ts';

/** Raise this together with private.medicine_terms_version() in the database. Every owner is then asked again. */
export const TERMS_VERSION = 1;

/** Word for word from clause 8.3.1. Don't edit it. */
export const SNOMED_NOTICE =
  'This material includes SNOMED Clinical Terms® (SNOMED CT®) which is used by permission of the International Health Terminology Standards Development Organisation (IHTSDO). All rights reserved. SNOMED CT®, was originally created by The College of American Pathologists. “SNOMED” and “SNOMED CT” are registered trademarks of the IHTSDO.';

export const TERMS: { title: string; text: string }[] = [
  {
    title: 'What this is',
    text: 'The suggestions come from Common Drug Codes for India by C-DAC, Pune. That list contains terms from SNOMED CT, which belongs to SNOMED International (IHTSDO). DawaReady gives your pharmacy a sub-licence to use those terms inside DawaReady.',
  },
  // 2.1.5
  { title: 'What you may do', text: 'You and your staff may use the suggestions in India to fill in and keep your pharmacy’s own stock list. You may correct what we fill in so that it matches the pack.' },
  // 2.5.1, 2.5.2, 2.5.3 and 2.4
  {
    title: 'What you may not do',
    text: 'You may not copy the list out, build another list or product from it, translate its SNOMED CT terms, or pass this sub-licence on to anyone else. You get no more rights than DawaReady has, and may not do anything with SNOMED CT that DawaReady’s own licence forbids.',
  },
  // 2.5.4 and 2.5.5
  {
    title: 'When it ends',
    text: 'It ends by itself if DawaReady’s own SNOMED CT licence ends. We will tell you if that is coming. You may then ask SNOMED International directly for a licence, or for its word that it won’t stop you, for a limited time. It may agree, but does not have to.',
  },
  // 2.5.6, 7 and 8.8
  {
    title: 'What we share',
    text: 'We keep a register with your pharmacy’s name, licence holder, licensed address and the date you accepted. We may show it, and these terms, to SNOMED International and to India’s National Resource Centre for EHR Standards at C-DAC.',
  },
  { title: 'Check the pack', text: 'The list can be wrong, incomplete or out of date, and nobody guarantees it. Always check what we fill in against the pack.' },
];

export interface RegisterRow {
  storeName: string;
  licenceHolder: string;
  address: string;
  web: string;
  /** Days, like 2027-01-01. */
  acceptedOn: string;
  acceptedBy: string;
  termsVersion: number;
}

/** A spreadsheet runs a cell that starts like a formula, and owners type these names themselves. */
const plain = (text: string) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

/** The register of sub-licences, with what clause 8.8 asks for. */
export const registerCsv = (rows: RegisterRow[], listDay: string) =>
  toCsv([
    ['Pharmacy', 'Licence holder', 'Address', 'Web address', 'Product', 'SNOMED CT content', 'Accepted on', 'Accepted by', 'Terms version'],
    ...rows.map((r) => [
      plain(r.storeName),
      plain(r.licenceHolder),
      plain(r.address),
      r.web,
      'DawaReady',
      listDay ? `Common Drug Codes for India, ${listDay}` : '',
      r.acceptedOn,
      plain(r.acceptedBy),
      r.termsVersion,
    ]),
  ]);
