/** Rules for choosing a password (37.1): the same minimum as sign-up. */
export const MIN_PASSWORD_LENGTH = 8;

/** Shown when a new password and its repeat differ (reset form, and sign-up since 40.1). */
export const PASSWORDS_DIFFER = "The two passwords don't match.";

/** Returns an error message, or null when the new password and its repeat are fine. */
export function newPasswordError(password: string, repeat: string): string | null {
  if (!password) return "Enter a new password.";
  if (password.length < MIN_PASSWORD_LENGTH) return `Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== repeat) return PASSWORDS_DIFFER;
  return null;
}

/** Where the reset link sends people to choose their new password. */
export const RESET_PASSWORD_PATH = "/reset-password";

/**
 * Shown after a reset is requested, whether or not an account exists for that email,
 * so the form can't be used to find out who has an account.
 */
export const RESET_EMAIL_SENT_MESSAGE =
  "If there's an account with that email, we've sent it a link to choose a new password. Check your spam folder if it doesn't arrive within a few minutes.";
