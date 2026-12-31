'use client';

import React from 'react';
import { useApp } from '@/components/AppProvider';
import { formatDateTimeIST } from '@/lib/compliance';
import type { AuditLogEntry } from '@/lib/types';
import { ActivityView, type ActivityItem } from './ActivityView';

export const toActivity = (log: AuditLogEntry): ActivityItem => ({
  id: log.id,
  text: log.summary,
  about: log.entityId,
  when: formatDateTimeIST(log.createdAt),
  who: log.actor,
});

export function Activity() {
  const { auditLogs } = useApp();
  return <ActivityView items={auditLogs.map(toActivity)}>Who changed what, newest first. The last 100 changes are kept.</ActivityView>;
}
