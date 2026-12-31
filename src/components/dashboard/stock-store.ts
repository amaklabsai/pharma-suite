import type { MedicineItem } from '@/lib/types';

/** Wherever a stock list is kept. Each change resolves to a message when it could not be saved, or null when it was. */
export interface StockStore {
  medicines: MedicineItem[];
  /** When someone last checked the list against the shelf. Empty until then. */
  confirmedAt: string;
  /** Who is signed in, offered as the person who checked. */
  checker: string;
  /** Why nothing can be changed. The list still shows. */
  locked?: string;
  /** Adds the medicine when it is not on the list. */
  save: (item: MedicineItem) => Promise<string | null>;
  remove: (item: MedicineItem) => Promise<string | null>;
  /** All of it is saved, or none. Only the medicines in "removed" are taken off the list. */
  importList: (items: MedicineItem[], removed: MedicineItem[]) => Promise<string | null>;
  confirm: (checkedBy: string) => Promise<string | null>;
}
