import { createClient } from '@supabase/supabase-js';
import { requireConfig } from './config';

/** Always a visitor, even when the reader is signed in: a signed-in person can't read other pharmacies. */
export function visitorClient() {
  const { url, key } = requireConfig();
  return createClient(url, key, {
    // Its own storage key keeps it apart from the signed-in client on the same page.
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'visitor' },
    // A page taken down must disappear at once, so nothing is kept from one visit to the next.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}
