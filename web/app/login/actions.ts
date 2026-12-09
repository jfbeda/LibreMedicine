"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NOT_CONFIGURED_MESSAGE, friendlyAuthError, loginErrorPath } from "@/lib/auth/errors";
import { googleLoginEnabled } from "@/lib/auth/google";
import { RESET_EMAIL_SENT_MESSAGE, RESET_PASSWORD_PATH } from "@/lib/auth/password";
import { safeNextPath } from "@/lib/auth/redirect";
import { USERNAME_TAKEN_MESSAGE, parseUsername } from "@/lib/auth/username";
import { isUsernameTaken } from "@/lib/auth/user";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string; message?: string };

/** The site's own origin (e.g. http://localhost:3000), used to build callback URLs. */
async function getOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  return { email, password, next };
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const { email, password, next } = readCredentials(formData);
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendlyAuthError(error) };

  redirect(next);
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const { email, password, next } = readCredentials(formData);
  if (!email || !password) return { error: "Enter an email and a password." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  // The same rules as the Account page (26.1), and nobody else may have it (33.6).
  const parsed = parseUsername(String(formData.get("username") ?? ""));
  if (!parsed.ok) return { error: `Username: ${parsed.error}` };
  if (await isUsernameTaken(parsed.username)) return { error: USERNAME_TAKEN_MESSAGE };

  const supabase = await createClient();
  const origin = await getOrigin();
  // No session yet (email confirmation), so the sign-up trigger copies the username
  // from the metadata into profiles.display_name (migration 0022).
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      data: { username: parsed.username },
    },
  });
  if (error) return { error: friendlyAuthError(error) };

  // If email confirmation is off, Supabase signs the user in straight away.
  if (data.session) redirect(next);

  return { message: "Check your email for a link to confirm your account, then sign in." };
}

/**
 * Emails a link to choose a new password (37.1). The link signs the person in and
 * opens /reset-password. Says the same thing whether or not the account exists.
 */
export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  const supabase = await createClient();
  const origin = await getOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(RESET_PASSWORD_PATH)}`,
  });
  // Only a rate limit is shown: anything else could reveal whether the account exists.
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { error: friendlyAuthError(error) };
  }
  if (error) console.error("Password reset email failed:", error.message);
  return { message: RESET_EMAIL_SENT_MESSAGE };
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  // Refused unless the setting is on, even if someone calls the action directly (21.4).
  if (!googleLoginEnabled()) {
    redirect(loginErrorPath("google_off"));
  }
  if (!isSupabaseConfigured()) {
    redirect(loginErrorPath("not_configured"));
  }
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  const supabase = await createClient();
  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) {
    redirect(loginErrorPath("google_failed"));
  }
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
