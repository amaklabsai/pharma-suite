import { useApp } from '@/components/AppProvider';
import type { StockStore } from './stock-store';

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
    checker: adminActor,
    save: (item) => done(() => upsertMedicine(item)),
    remove: (item) => done(() => deleteMedicine(item.id)),
    importList: (items, removed) => done(() => bulkImportMedicines(items, removed.length > 0)),
    confirm: (checkedBy) => done(() => confirmStock(checkedBy)),
  };
}
