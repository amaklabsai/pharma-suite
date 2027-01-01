import { useApp } from '@/components/AppProvider';
import { SEED_MEDICINES } from '@/lib/data/seed';
import type { ListedMedicine } from '@/lib/medicine-list';
import type { StockStore } from './stock-store';

/** The sample has no database, so it knows only its own medicines. */
const SAMPLE_LIST: ListedMedicine[] = SEED_MEDICINES.filter((m) => m.category !== 'Medical Device' && !m.isBannedFdc).map((m) => ({ ...m, name: m.brandName }));
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The stock list of the browser-only dashboard, where saving can't be refused. */
export function useBrowserStock(): StockStore {
  const { medicines, storeProfile, adminActor, upsertMedicine, deleteMedicine, bulkImportMedicines, confirmStock } = useApp();
  const done = async (work: () => void) => {
    work();
    return null;
  };
  return {
    medicines,
    confirmedAt: storeProfile.stockLastUpdatedAt,
    hospital: storeProfile.hospitalPtrPtcMode,
    checker: adminActor,
    suggestCredit: 'The sample knows only a few medicines.',
    suggest: async (text) => SAMPLE_LIST.filter((m) => key(m.name).startsWith(key(text))),
    save: (item) => done(() => upsertMedicine(item)),
    remove: (item) => done(() => deleteMedicine(item.id)),
    importList: (items, removed) => done(() => bulkImportMedicines(items, removed)),
    confirm: (checkedBy) => done(() => confirmStock(checkedBy)),
  };
}
