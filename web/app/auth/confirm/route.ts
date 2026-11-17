import { NextResponse, type NextRequest } from "next/server";
import { parseConfirmParams } from "@/lib/auth/confirm";
import { friendlyAuthError, NOT_CONFIGURED_MESSAGE } from "@/lib/auth/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Email confirmation links land here (set up in the Supabase email template, see
 * docs/SETUP-supabase.md). Unlike /auth/callback, this works in any browser or
 * device, because the link carries everything needed to verify it.
 */
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  const fail = (message: string) =>
    NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(message)}`, origin));

  if (!isSupabaseConfigured()) return fail(NOT_CONFIGURED_MESSAGE);

  const parsed = parseConfirmParams(request.nextUrl.searchParams);
  if (!parsed) return fail("This confirmation link is incomplete. Please use the link from your latest email.");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: parsed.type, token_hash: parsed.tokenHash });
  if (error) return fail(friendlyAuthError(error));

  return NextResponse.redirect(new URL(parsed.next, origin));
}
