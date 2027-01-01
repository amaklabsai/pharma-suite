import type { ReactNode } from 'react';
import type { ListedMedicine } from '@/lib/medicine-list';
import type { ColumnMatch } from '@/lib/stock-file';
import type { MedicineItem } from '@/lib/types';

/** What the history keeps about a file. */
export interface StockFile {
  name: string;
  columns: ColumnMatch;
  leftOut: number;
}

/** Wherever a stock list is kept. Each change resolves to a message when it could not be saved, or null when it was. */
export interface StockStore {
  medicines: MedicineItem[];
  /** When someone last checked the list against the shelf. Empty until then. */
  confirmedAt: string;
  /** Customers see the company, PTR and PTC. */
  hospital: boolean;
  /** Who is signed in, offered as the person who checked. */
  checker: string;
  /** Why nothing can be changed. The list still shows. */
  locked?: string;
  /** How earlier files were read, newest first, so the next one like it needs no matching. */
  earlier?: ColumnMatch[];
  /** Where past files and checks are listed, if they are kept. */
  historyHref?: string;
  /** Shown above the list. */
  notice?: ReactNode;
  /** Medicines whose name starts with this, to fill in the form. Left out until the owner has accepted the list's terms. */
  suggest?: (text: string) => Promise<ListedMedicine[]>;
  /** Who made that list. Its licence asks for this to be shown. */
  suggestCredit: string;
  /** Adds the medicine when it is not on the list. */
  save: (item: MedicineItem) => Promise<string | null>;
  remove: (item: MedicineItem) => Promise<string | null>;
  /** All of it is saved, or none. Only the medicines in "removed" are taken off the list. */
  importList: (items: MedicineItem[], removed: MedicineItem[], file: StockFile) => Promise<string | null>;
  confirm: (checkedBy: string) => Promise<string | null>;
}
