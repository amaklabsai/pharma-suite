/** Days are written YYYY-MM-DD, so they compare correctly as text. */

/** The day in India, shifted if asked. The server's own clock may be on another day. */
export const indianDate = (shift = 0) =>
  new Date(Date.now() + shift * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const toIndianDate = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** 31 January plus one month is the last day of February, not early March. */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

/** Paying early never loses days: a renewal starts from the paid date, or from today if that has passed. */
export const renewedUntil = (paidUntil: string, today: string, months: number) => addMonths(paidUntil > today ? paidUntil : today, months);

export type PageState = 'live' | 'draft' | 'suspended' | 'unpaid';

/** Same rule as live_pharmacies() in the database. */
export const pageState = (publishedAt: string | null, suspendedAt: string | null, paidUntil: string): PageState =>
  suspendedAt ? 'suspended' : !publishedAt ? 'draft' : paidUntil < indianDate(-30) ? 'unpaid' : 'live';

/** Bills are numbered within a financial year, which starts on 1 April in India. */
export function financialYear(iso: string) {
  const [y, m] = toIndianDate(iso).split('-').map(Number);
  const from = m >= 4 ? y : y - 1;
  return { label: `${String(from).slice(2)}-${String(from + 1).slice(2)}`, start: `${from}-04-01T00:00:00+05:30` };
}
