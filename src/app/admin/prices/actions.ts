'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';

/** Draws the home page again, so it shows the new prices at once. */
export async function refreshHomePage() {
  await requireAdmin('/admin/prices');
  revalidatePath('/');
}
