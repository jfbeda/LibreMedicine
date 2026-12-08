import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/auth/public-paths";
import { safeNextPath } from "@/lib/auth/redirect";
import { START_PATH } from "@/lib/auth/routes";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Runs before every page request (Next.js 16 "proxy", formerly "middleware").
 * 1. Refreshes the Supabase session cookie so Server Components see a fresh login.
 * 2. Sends logged-out visitors on non-public paths to /login?next=<where they were going>.
 * 3. Sends signed-in users who open /login straight on (to ?next= or the questions),
 *    and those who open /try (for logged-out visitors) to Practise.
 *
 * This is an optimistic check for a better experience. Real protection of data
 * comes from row level security in the database.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let loggedIn = false;

  if (isSupabaseConfigured()) {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createServerClient<Database>(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    });

    // getUser() checks the token with Supabase rather than trusting the cookie.
    const { data } = await supabase.auth.getUser();
    loggedIn = Boolean(data.user);
  }

  const { pathname, search } = request.nextUrl;

  if (loggedIn && (pathname === "/login" || pathname === "/login/")) {
    const next = request.nextUrl.searchParams.get("next");
    const target = new URL(next ? safeNextPath(next) : START_PATH, request.url);
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  // "Try 10 questions" is for logged-out visitors; signed-in people practise properly (26.2).
  if (loggedIn && (pathname === "/try" || pathname === "/try/")) {
    const redirect = NextResponse.redirect(new URL(START_PATH, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  if (!loggedIn && !isPublicPath(pathname)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    const redirect = NextResponse.redirect(loginUrl);
    // Keep any refreshed or cleared auth cookies on the redirect.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  return response;
}

export const config = {
  // Skip Next.js internals and static files (including the manifest, 28.2); run on everything else.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)"],
};
