import { NextResponse, type NextRequest } from "next/server";
import { friendlyAuthError, NOT_CONFIGURED_MESSAGE } from "@/lib/auth/errors";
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

  const fail = (message: string) =>
    NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(message)}`, origin));

  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED_MESSAGE);

  // Supabase passes errors back as query parameters (e.g. the user cancelled Google sign-in).
  const providerError = searchParams.get("error_description") ?? searchParams.get("error");
  if (providerError) return fail(providerError);
  if (!code) return fail("The sign-in link is missing its code. Please try again.");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail(friendlyAuthError(error));

  return NextResponse.redirect(new URL(next, origin));
}
