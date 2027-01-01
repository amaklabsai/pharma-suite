// The shared list behind the suggestions in the medicine form. It comes from Common Drug Codes for India
// (C-DAC, CC BY 4.0), which uses international salt names and long form names. Both are shortened here to what a pack in India says.
import type { MedicineItem } from './types';

export interface ListedMedicine {
  name: string;
  genericName: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
}

export const LIST_CREDIT = 'From Common Drug Codes for India, C-DAC. CC BY 4.0, names shortened. Includes SNOMED CT® terms.';
export const LIST_FILES = ['BrandMaster.txt', 'ProductMaster.txt', 'GenericMaster.txt', 'SupplierMaster.txt', 'DrugFormMaster.txt'];

/** The same medicine under the name printed in India. */
const INDIAN_NAMES: [RegExp, string][] = [
  [/\bacetaminophen\b/gi, 'paracetamol'],
  [/\blevalbuterol\b/gi, 'levosalbutamol'],
  [/\balbuterol\b/gi, 'salbutamol'],
  [/\brifampin\b/gi, 'rifampicin'],
  [/\bglyburide\b/gi, 'glibenclamide'],
  [/\bnorepinephrine\b/gi, 'noradrenaline'],
  [/\bepinephrine\b/gi, 'adrenaline'],
  [/\bmeperidine\b/gi, 'pethidine'],
  [/\bursodiol\b/gi, 'ursodeoxycholic acid'],
  [/\betamsylate\b/gi, 'ethamsylate'],
  [/\blidocaine\b/gi, 'lignocaine'],
  [/\bmicrograms?\b/gi, 'mcg'],
];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

export function shortForm(form: string): string {
  return capital(
    tidy(form)
      .replace(/^conventional release and prolonged-release/i, 'Conventional and prolonged-release')
      .replace(/\boral (?=tablet|capsule|syrup|suspension)/i, '')
      .replace(/\bcutaneous (?=cream|ointment|gel|lotion)/i, '')
      .replace(/^solution for (?=injection|infusion)/i, '')
      .replace(/^powder for solution for /i, 'Powder for ')
  );
}

/** "Acetaminophen 325 mg and ibuprofen 400 mg oral tablet" as [["Paracetamol", "325 mg"], ["Ibuprofen", "400 mg"]]. */
export function readSalts(generic: string, form: string): [salt: string, strength: string][] {
  const at = form ? generic.toLowerCase().lastIndexOf(form.toLowerCase()) : -1;
  return tidy(at > 0 ? generic.slice(0, at) : generic)
    .split(' and ')
    .map((part) => {
      let text = part
        // "Pantoprazole (as pantoprazole sodium)" only repeats itself. A bracket that names something else is kept.
        .replace(/^(.+?) \(as ([^)]*)\)/i, (all, salt: string, as: string) =>
          as.toLowerCase().startsWith(salt.toLowerCase()) || /^clavulanic acid$/i.test(salt) ? salt : all
        )
        .replace(/\/1 each\b/g, '')
        .replace(/\/1 (?=[a-z])/gi, '/');
      for (const [from, to] of INDIAN_NAMES) text = text.replace(from, to);
      const [, salt, strength] = tidy(text).match(/^(.+?) (\d[\d.,]* .+)$/) ?? ['', tidy(text), ''];
      return [capital(salt), strength];
    });
}

function table(files: Map<string, string>, file: string, columns: string[]): string[][] {
  const [head = '', ...lines] = (files.get(file) ?? '').split(/\r?\n/);
  const names = head
    .replace(/^\uFEFF/, '')
    .split('\t')
    .map((h) => h.trim());
  const at = columns.map((c) => names.indexOf(c));
  if (at.includes(-1)) throw new Error(`${file} is missing or has different headings. Choose the "Flat Files Package" of Common Drug Codes for India.`);
  return lines.filter(Boolean).map((line) => {
    const cells = line.split('\t');
    return at.map((i) => tidy(cells[i] ?? ''));
  });
}

/** Everything in the package that names a medicine, its salts and its company, once each. */
export function readMedicineList(files: Map<string, string>): { medicines: ListedMedicine[]; leftOut: number; sourceDay: string } {
  const lookup = (file: string, column: string) => new Map(table(files, file, ['Identifier', column]).map(([id, value]) => [id, value]));
  const products = lookup('ProductMaster.txt', 'Product Name');
  const companies = lookup('SupplierMaster.txt', 'Supplier Name');
  const forms = lookup('DrugFormMaster.txt', 'Dose Form');
  const generics = new Map(
    table(files, 'GenericMaster.txt', ['Identifier', 'Generic Name', 'Dose Form']).map(([id, name, formId]) => {
      const form = forms.get(formId) ?? '';
      const salts = readSalts(name, form);
      const strength = salts.every(([, s]) => s) ? salts.map(([, s]) => s).join(' + ') : '';
      return [
        id,
        {
          genericName: salts.map((s) => s.join(' ').trim()).join(' + '),
          dosageForm: shortForm(form),
          strength: strength.length > 100 ? '' : strength,
        },
      ];
    })
  );

  const medicines = new Map<string, ListedMedicine>();
  let leftOut = 0;
  let latest = '';
  for (const [product, supplier, generic, changed] of table(files, 'BrandMaster.txt', ['Product Identifier', 'Supplier Identifier', 'Generic Identifier', 'last_updated_on'])) {
    if (/^\d{8}$/.test(changed) && changed > latest) latest = changed;
    const name = products.get(product);
    const manufacturer = companies.get(supplier);
    const salts = generics.get(generic);
    // The lengths are the limits of the database.
    if (!name || !manufacturer || !salts || name.length > 150 || manufacturer.length > 200 || salts.genericName.length > 300 || salts.dosageForm.length > 100) {
      leftOut++;
      continue;
    }
    const m = { name, manufacturer, ...salts };
    const key = Object.values(m).join('\t').toLowerCase();
    if (!medicines.has(key)) medicines.set(key, m);
  }
  if (medicines.size === 0 || !latest) throw new Error('There are no medicines in this package.');
  return { medicines: [...medicines.values()], leftOut, sourceDay: `${latest.slice(0, 4)}-${latest.slice(4, 6)}-${latest.slice(6)}` };
}

/** "Dolo" with one salt of 650 mg is sold as Dolo 650 mg. Liquids and combinations are rarely named that way. */
export function brandWithStrength({ name, strength }: Pick<ListedMedicine, 'name' | 'strength'>): string {
  const number = strength.match(/^[\d.,]+/)?.[0];
  if (!number || /[/+]/.test(strength) || [...name.matchAll(/[\d.]+/g)].some(([n]) => n === number)) return name;
  return `${name} ${strength}`;
}

/** What choosing a suggestion fills in. Price, pack, expiry, stock, type and sale rule are only on the pack in the pharmacist's hand. */
export function fillFrom(m: ListedMedicine): Partial<MedicineItem> {
  return {
    brandName: brandWithStrength(m),
    genericName: m.genericName,
    manufacturer: m.manufacturer,
    dosageForm: m.dosageForm,
    strength: m.strength,
    // As ticking the box does: pregabalin is Schedule H1 by law.
    ...(/\bpregabalin\b/i.test(m.genericName) && { isPregabalin: true, scheduleClass: 'H1' as const }),
  };
}

// Schedule H1 of the Drugs Rules, entries 1 to 51. Checked on 1 January 2027 against secondary sources, not the Gazette,
// so it is only a reminder to look at the pack. A salt missing from it means nothing.
const H1 =
  /\b(alprazolam|balofloxacin|buprenorphine|capreomycin|cefdinir|cefditoren|cefepime|cefetamet|cefixime|cefoperazone|cefotaxime|cefpirome|cefpodoxime|ceftazidime|ceftibuten|ceftizoxime|ceftriaxone|chlordiazepoxide|clofazimine|codeine|cycloserine|diazepam|diphenoxylate|doripenem|ertapenem|ethambutol|ethionamide|faropenem|gemifloxacin|imipenem|isoniazid|levofloxacin|meropenem|midazolam|moxifloxacin|nitrazepam|pentazocine|prulifloxacin|pyrazinamide|rifabutin|rifampicin|rifampin|aminosalicylate|sparfloxacin|thiacetazone|tramadol|zolpidem|oxytocin|tapentadol|oseltamivir|zanamivir|pregabalin)\b/i;
const FOR_SKIN = /^(cream|ointment|gel|lotion|cutaneous|topical)\b/i;

/** The salt that puts a medicine on Schedule H1, or null. Medicines put on the skin are exempt; eye, ear and nose drops are not. */
export const h1Salt = (genericName: string, dosageForm: string) =>
  FOR_SKIN.test(dosageForm.trim()) ? null : (genericName.match(H1)?.[0].toLowerCase() ?? null);
