'use client';

import React from 'react';
import { useApp } from '@/components/AppProvider';
import { hasTier, isExpired, lacksHospitalPrice, validateMedicineItem } from '@/lib/compliance';
import { freshnessText, rulesAhead, todayInWords } from '@/lib/labels';
import { getTodos } from '@/lib/todos';
import { toActivity } from './Activity';
import { TodayView } from './TodayView';
import { useBrowserStock } from './use-browser-stock';

export function Today() {
  const { storeProfile: s, pharmacistProfile, medicines, inquiries, rxOrders, auditLogs, packageTier: tier, missing } = useApp();
  const { checker, confirm } = useBrowserStock();
  const asked = hasTier(tier, 'growth') ? inquiries.filter((i) => i.status === 'new') : [];
  const kept = medicines.filter((m) => !isExpired(m));

  const todos = getTodos({
    tier,
    store: s,
    pharmacist: pharmacistProfile,
    gaps: missing,
    waiting: {
      orders: hasTier(tier, 'pro') ? rxOrders.filter((o) => o.verificationStatus === 'pending').length : 0,
      questions: asked.length,
      complaints: asked.filter((i) => i.topic === 'complaint').length,
    },
    stock: {
      count: medicines.length,
      confirmedAt: s.stockLastUpdatedAt,
      edited: medicines.filter((m) => m.updatedAt > s.stockLastUpdatedAt).length,
      expired: medicines.length - kept.length,
      breaking: kept.filter((m) => validateMedicineItem(m).some((i) => i.severity === 'error')).length,
      unpriced: s.hospitalPtrPtcMode ? medicines.filter(lacksHospitalPrice).length : 0,
    },
    audit: { checks: s.darkPatternAuditState, signedAt: s.darkPatternAuditCompletedAt },
  });

  return (
    <TodayView
      day={todayInWords()}
      todos={todos}
      fresh={freshnessText(s.stockLastUpdatedAt)}
      confirmedBy={s.stockConfirmedBy}
      activity={auditLogs.slice(0, 4).map(toActivity)}
      ahead={rulesAhead()}
      check={medicines.length > 0 ? { count: medicines.length, checker, confirm } : undefined}
    />
  );
}
