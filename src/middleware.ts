import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookieOptions, supabaseConfig } from '@/lib/supabase/config';

/** Keeps people signed in by renewing the session before a page is drawn. Visitors go to the sign-in page. The pages themselves decide who gets in. */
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
  const { data } = await supabase.auth.getClaims();
  const { pathname } = request.nextUrl;
  if (data?.claims.email || pathname === '/signin') return response;

  // Sent on from here, because by the time a page finds out, its loading screen is already on its way.
  const signIn = NextResponse.redirect(new URL(`/signin?next=${encodeURIComponent(pathname)}`, request.url));
  response.cookies.getAll().forEach((cookie) => signIn.cookies.set(cookie));
  signIn.headers.set('Cache-Control', 'private, no-store');
  return signIn;
}

// Public pages are left out on purpose: they never need a session.
export const config = { matcher: ['/signin', '/pharmacies/:path*', '/admin/:path*'] };
