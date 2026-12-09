/**
 * Turns Supabase auth errors into short, plain-English messages for the login form.
 * Used for errors returned directly by the form's Server Actions (never via a URL).
 * Unknown errors fall back to Supabase's own message so nothing is hidden.
 */
export function friendlyAuthError(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return GENERIC_MESSAGE;
  const code = error.code ?? "";
  if (code in LOGIN_ERROR_MESSAGES) return LOGIN_ERROR_MESSAGES[code as LoginErrorCode];
  if (/invalid login credentials/i.test(error.message ?? "")) return LOGIN_ERROR_MESSAGES.invalid_credentials;
  return error.message || GENERIC_MESSAGE;
}

export const NOT_CONFIGURED_MESSAGE = "Login is not set up yet. The site owner needs to finish docs/SETUP-supabase.md.";

const GENERIC_MESSAGE = "Something went wrong signing you in. Please try again.";

/**
 * Fixed messages for errors passed to /login?error=<code>. Only these codes are
 * accepted; anything else shows the generic message, so a crafted link can't
 * put its own text on the page.
 */
export const LOGIN_ERROR_MESSAGES = {
  // Our own codes
  not_configured: NOT_CONFIGURED_MESSAGE,
  missing_code: "The sign-in link is missing its code. Please try again.",
  link_incomplete: "This confirmation link is incomplete. Please use the link from your latest email.",
  google_failed: "Google sign-in couldn't start. Please try again.",
  google_off: "Signing in with Google isn't available. Please use your email and a password.",
  auth_failed: GENERIC_MESSAGE,
  // Supabase codes
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed: "Please confirm your email first. Check your inbox for the link we sent.",
  user_already_exists: "An account with this email already exists. Try signing in instead.",
  email_exists: "An account with this email already exists. Try signing in instead.",
  weak_password: "That password is too weak. Use at least 8 characters with a mix of letters and numbers.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  over_email_send_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  provider_disabled: "This sign-in method is not turned on yet.",
  otp_expired:
    "This link has expired or has already been used. Sign in, or get a new link by signing up again or using \"Forgot your password?\".",
  access_denied: "Sign-in was cancelled or refused. Please try again.",
  bad_code_verifier:
    "This sign-in link must be opened in the same browser you started in. Please try again from that browser.",
  flow_state_not_found: "This sign-in link has expired. Please try again.",
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERROR_MESSAGES;

/** The message for a ?error= code: a known message, a generic one for unknown codes, or undefined if none. */
export function loginErrorMessage(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return Object.hasOwn(LOGIN_ERROR_MESSAGES, code) ? LOGIN_ERROR_MESSAGES[code as LoginErrorCode] : GENERIC_MESSAGE;
}

/** Picks the ?error= code for a Supabase error: its own code if we know it, otherwise "auth_failed". */
export function loginErrorCode(error: { code?: string } | null | undefined): LoginErrorCode {
  const code = error?.code;
  return code && Object.hasOwn(LOGIN_ERROR_MESSAGES, code) ? (code as LoginErrorCode) : "auth_failed";
}

/** The /login URL path for an error code. */
export function loginErrorPath(code: LoginErrorCode): string {
  return `/login?error=${code}`;
}
