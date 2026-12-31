'use client';

import React from 'react';
import { useApp } from '@/components/AppProvider';
import { AuditView } from './AuditView';

export function Audit() {
  const { storeProfile: s, medicines, updateDarkPatternAudit } = useApp();
  const save = async (checks: Record<string, boolean>, sign?: boolean) => {
    updateDarkPatternAudit(checks, sign);
    return null;
  };
  return (
    <AuditView
      saved={s.darkPatternAuditState}
      signedAt={s.darkPatternAuditCompletedAt}
      noHistory={medicines.filter((m) => m.sellingPrice > 0 && m.sellingPrice < m.mrp && !(m.priorPrice30d > 0)).length}
      onTick={(checks) => save(checks)}
      onSign={(checks) => save(checks, true)}
    />
  );
}
