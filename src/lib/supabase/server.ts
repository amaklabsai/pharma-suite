import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { cookieOptions, requireConfig } from './config';

/** Acts as whoever is signed in. One per request, never shared. */
export async function serverClient() {
  const { url, key } = requireConfig();
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items) => {
        try {
          items.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // A page can't set cookies while it is being drawn. The middleware has already renewed the session.
        }
      },
    },
  });
}
