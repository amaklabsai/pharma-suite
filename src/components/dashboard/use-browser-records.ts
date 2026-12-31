import { useApp } from '@/components/AppProvider';
import { pharmacistActor } from '@/lib/disclosures';
import { NO_PHARMACIST, type OrderStore, type QuestionStore } from './record-stores';

const done = async (work: () => void) => {
  work();
  return null;
};

/** The questions of the browser-only dashboard, where saving can't be refused. */
export function useBrowserQuestions(): QuestionStore {
  const { inquiries, updateInquiryStatus } = useApp();
  return { inquiries, setStatus: (i, status) => done(() => updateInquiryStatus(i.id, status)) };
}

export function useBrowserOrders(): OrderStore {
  const { rxOrders, medicines, storeProfile, pharmacistProfile, reviewRxOrder, path } = useApp();
  const name = pharmacistActor(pharmacistProfile);
  return {
    orders: rxOrders,
    medicines,
    district: storeProfile.revenueDistrict,
    rxEmail: storeProfile.registeredRxEmail,
    signer: name ? { name } : { problem: NO_PHARMACIST },
    needsFile: false,
    readFile: async ({ rxFileDataUrl: url }) => (url ? { url, image: url.startsWith('data:image') } : 'missing'),
    review: (o, decision, checks, reason) => done(() => reviewRxOrder(o.id, decision, checks, reason)),
    memoHref: (o) => path(`/print/memo?order=${encodeURIComponent(o.id)}`),
  };
}
