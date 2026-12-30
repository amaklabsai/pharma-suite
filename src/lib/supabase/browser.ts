import { createBrowserClient } from '@supabase/ssr';
import { cookieOptions, requireConfig } from './config';

/** Acts as whoever is signed in. Public pages must not use it: a signed-in person can't read other pharmacies. */
export function browserClient() {
  const { url, key } = requireConfig();
  return createBrowserClient(url, key, { cookieOptions });
}
