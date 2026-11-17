import { NextResponse, type NextRequest } from "next/server";
import { loginErrorCode, loginErrorPath, type LoginErrorCode } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Supabase sends users here after Google sign-in or after clicking the email
 * confirmation link. We swap the one-time code for a session cookie, then send
 * the user on to where they were going.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  const fail = (errorCode: LoginErrorCode) => NextResponse.redirect(new URL(loginErrorPath(errorCode), origin));

  if (!isSupabaseConfigured()) return fail("not_configured");

  // Supabase passes errors back as query parameters (e.g. the user cancelled Google sign-in).
  // Only the code is used: its own description text is never shown.
  const providerError = searchParams.get("error_code") ?? searchParams.get("error");
  if (providerError) return fail(loginErrorCode({ code: providerError }));
  if (!code) return fail("missing_code");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail(loginErrorCode(error));

  return NextResponse.redirect(new URL(next, origin));
}
