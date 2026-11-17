import { NextResponse, type NextRequest } from "next/server";
import { parseConfirmParams } from "@/lib/auth/confirm";
import { loginErrorCode, loginErrorPath, type LoginErrorCode } from "@/lib/auth/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Email confirmation links land here (set up in the Supabase email template, see
 * docs/SETUP-supabase.md). Unlike /auth/callback, this works in any browser or
 * device, because the link carries everything needed to verify it.
 */
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  const fail = (errorCode: LoginErrorCode) => NextResponse.redirect(new URL(loginErrorPath(errorCode), origin));

  if (!isSupabaseConfigured()) return fail("not_configured");

  const parsed = parseConfirmParams(request.nextUrl.searchParams);
  if (!parsed) return fail("link_incomplete");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: parsed.type, token_hash: parsed.tokenHash });
  if (error) return fail(loginErrorCode(error));

  return NextResponse.redirect(new URL(parsed.next, origin));
}
