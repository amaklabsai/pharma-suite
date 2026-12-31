'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { TodayView, type TodayProps } from '@/components/dashboard/TodayView';
import { saveMessage } from '@/lib/sign-in';
import { browserClient } from '@/lib/supabase/browser';

interface Props extends TodayProps {
  pharmacyId: string;
  /** Who is signed in and how much there is to check. Null when nothing can be confirmed. */
  toCheck: { checker: string; count: number } | null;
}

export function PharmacyToday({ pharmacyId, toCheck, ...rest }: Props) {
  const router = useRouter();
  const confirm = async (checkedBy: string) => {
    const { error } = await browserClient().rpc('confirm_stock', { p_pharmacy: pharmacyId, p_checked_by: checkedBy });
    if (error) return saveMessage(error);
    router.refresh();
    return null;
  };
  return <TodayView {...rest} check={toCheck ? { ...toCheck, confirm } : undefined} />;
}
