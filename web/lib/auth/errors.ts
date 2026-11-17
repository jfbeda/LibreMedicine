/**
 * Turns Supabase auth errors into short, plain-English messages for the login page.
 * Unknown errors fall back to Supabase's own message so nothing is hidden.
 */
export function friendlyAuthError(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return "Something went wrong. Please try again.";
  const code = error.code ?? "";
  const message = error.message ?? "";

  switch (code) {
    case "invalid_credentials":
      return "That email and password don't match. Check them and try again.";
    case "email_not_confirmed":
      return "Please confirm your email first. Check your inbox for the link we sent.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "weak_password":
      return "That password is too weak. Use at least 8 characters with a mix of letters and numbers.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "provider_disabled":
      return "This sign-in method is not turned on yet.";
  }

  if (/invalid login credentials/i.test(message)) {
    return "That email and password don't match. Check them and try again.";
  }
  return message || "Something went wrong. Please try again.";
}

export const NOT_CONFIGURED_MESSAGE =
  "Login is not set up yet. The site owner needs to finish docs/SETUP-supabase.md.";
