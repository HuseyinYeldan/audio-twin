import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Keeps the Supabase auth session fresh. Does nothing in demo mode. */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  // getClaims refreshes an expired session (writing the new cookies above) and
  // otherwise verifies the JWT locally, so most requests never reach Supabase Auth.
  await supabase.auth.getClaims();
  return response;
}

// Each run of this file is a paid-for server call, so it only runs where a page
// reads the session on the server: the signed-in pages and sign-in itself
// (their Server Functions post to the same paths, so they're covered too).
// Public pages read nothing, and the header checks the cookie in the browser.
//
// Link preloads are skipped as well. They stop before reading the session (the
// Supabase client waits for a real request), so refreshing there would only
// race the real visit. Next.js hides these headers from the code above, so the
// check has to live here, written out in full: the matcher must be a literal.
export const config = {
  matcher: [
    {
      source: "/(find|status|closest|settings|admin|signin)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "next-router-segment-prefetch" },
      ],
    },
    "/admin/:path*",
    "/api/checkout/polar",
  ],
};
