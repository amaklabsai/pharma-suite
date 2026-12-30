import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookieOptions, supabaseConfig } from '@/lib/supabase/config';

/** Keeps people signed in by renewing the session before a page is drawn. The pages themselves decide who gets in. */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfig) return response;

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Stops a shared cache from handing one person's session to another.
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  // Nothing may run between creating the client and this call, or people get signed out at random.
  await supabase.auth.getClaims();
  return response;
}

// Public pages are left out on purpose: they never need a session.
export const config = { matcher: ['/signin', '/pharmacies/:path*', '/admin/:path*'] };
