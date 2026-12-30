/** Null until both values are in .env.local. The sample and the browser-only pharmacies work without them. */
export const supabaseConfig = (() => {
  // Next.js only fills these in when each name is written out in full.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
})();

/** The same for every client, or one would not recognise the cookie another wrote. */
export const cookieOptions = { path: '/', sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' };

export function requireConfig() {
  if (!supabaseConfig) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local');
  return supabaseConfig;
}
