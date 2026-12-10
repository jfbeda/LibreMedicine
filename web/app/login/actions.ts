"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NOT_CONFIGURED_MESSAGE, friendlyAuthError, loginErrorPath } from "@/lib/auth/errors";
import { googleLoginEnabled } from "@/lib/auth/google";
import {
  LOGIN_MISMATCH_MESSAGE,
  NO_EMAIL_CONSENT_NEEDED,
  exactIlikePattern,
  isNoEmailAddress,
  loginKind,
  makeNoEmailAddress,
  tidyUsername,
} from "@/lib/auth/no-email";
import { RESET_EMAIL_SENT_MESSAGE, RESET_PASSWORD_PATH } from "@/lib/auth/password";
import { safeNextPath } from "@/lib/auth/redirect";
import { USERNAME_TAKEN_MESSAGE, parseUsername } from "@/lib/auth/username";
import { isUsernameTaken } from "@/lib/auth/user";
import { createAdminClient, hashNetworkAddress } from "@/lib/supabase/admin";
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

/** The client's network address as the host reports it (Vercel sets x-forwarded-for). */
async function networkAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * The email behind a username (39.13), found with the service role key, since emails
 * aren't readable otherwise. Null if there's no such username, or no key.
 */
async function emailForUsername(entry: string): Promise<string | null> {
  const admin = createAdminClient();
  const username = tidyUsername(entry);
  if (!admin || username.length < 2) return null;
  // Usernames are unique ignoring capitals (0027): an exact, case-insensitive match.
  const { data, error } = await admin
    .from("profiles")
    .select("id")
    .ilike("display_name", exactIlikePattern(username))
    .limit(2);
  if (error || !data || data.length !== 1) return null;
  const { data: found, error: userError } = await admin.auth.admin.getUserById(data[0].id);
  return userError ? null : (found.user?.email ?? null);
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const entry = String(formData.get("login") ?? formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  if (!entry || !password) return { error: "Enter your username or email, and your password." };

  // A username (no "@") is looked up first (39.13). Every failure gets the same answer,
  // so the form never tells anyone whether a username exists.
  const byUsername = loginKind(entry) === "username";
  const email = byUsername ? await emailForUsername(entry) : entry;
  if (!email) return { error: LOGIN_MISMATCH_MESSAGE };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const credentials = error.code === "invalid_credentials" || /invalid login credentials/i.test(error.message ?? "");
    return { error: credentials ? LOGIN_MISMATCH_MESSAGE : friendlyAuthError(error) };
  }

  redirect(next);
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const { email, password, next } = readCredentials(formData);
  const noEmailAllowed = Boolean(createAdminClient());
  if (!email && !noEmailAllowed) return { error: "Enter an email and a password." };
  if (!password) return { error: email ? "Enter a password." : "Enter a password (an email is optional)." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (email && isNoEmailAddress(email)) return { error: "Please enter a real email address, or leave it empty." };
  // The same rules as the Account page (26.1), and nobody else may have it (33.6).
  const parsed = parseUsername(String(formData.get("username") ?? ""));
  if (!parsed.ok) return { error: `Username: ${parsed.error}` };
  if (await isUsernameTaken(parsed.username)) return { error: USERNAME_TAKEN_MESSAGE };

  if (!email) return signUpWithoutEmail(parsed.username, password, next, formData.get("no_email_ok") === "on");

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
 * An account without an email (39.13): made on the server with the service role key,
 * already confirmed (so no email is sent), with a random address on the reserved
 * ".invalid" domain, then signed in straight away. Limited per network and site-wide
 * each hour (migration 0034).
 */
async function signUpWithoutEmail(
  username: string,
  password: string,
  next: string,
  understood: boolean,
): Promise<AuthFormState> {
  if (!understood) return { error: NO_EMAIL_CONSENT_NEEDED };
  const admin = createAdminClient();
  const ipHash = hashNetworkAddress(await networkAddress());
  if (!admin || !ipHash) return { error: "Enter an email and a password." };

  const claim = await admin.rpc("claim_no_email_signup", { p_ip_hash: ipHash });
  if (claim.error) {
    console.error("No-email sign-up limit unavailable:", claim.error.message);
    return { error: "Signing up without an email isn't available just now. Please use an email, or try again later." };
  }
  if (claim.data !== true) {
    return { error: "Too many accounts have been made without an email just now. Please use an email, or try again in an hour." };
  }

  const placeholder = makeNoEmailAddress(randomBytes(12).toString("hex"));
  // The sign-up trigger copies the username from the metadata (migration 0022).
  const { error } = await admin.auth.admin.createUser({
    email: placeholder,
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) {
    console.error("No-email sign-up failed:", error.message);
    return { error: friendlyAuthError(error) };
  }

  const supabase = await createClient();
  const signedIn = await supabase.auth.signInWithPassword({ email: placeholder, password });
  if (signedIn.error) {
    return { error: `Your account was made, but signing in failed. Sign in with your username, ${username}.` };
  }
  redirect(next);
}

/**
 * Emails a link to choose a new password (37.1). The link signs the person in and
 * opens /reset-password. Says the same thing whether or not the account exists.
 */
export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED_MESSAGE };
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };
  // An account without an email (39.13) has an address that can't receive mail: send
  // nothing, and answer as for any other address.
  if (isNoEmailAddress(email)) return { message: RESET_EMAIL_SENT_MESSAGE };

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
