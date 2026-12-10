/**
 * Accounts without an email (task 39.13). Supabase needs an email or a phone number
 * for every account, so an account made without one is given a random address on
 * "no-email.invalid": the ".invalid" top-level domain is reserved (RFC 2606) and can
 * never receive mail, and the address never contains the username. Such accounts are
 * created on the server, already confirmed, so no email is ever sent.
 *
 * Pure, so it's tested without Supabase; the server side is in app/login/actions.ts.
 */

export const NO_EMAIL_DOMAIN = "no-email.invalid";

/** How often (in different questions answered) an account without an email is reminded to add one. */
export const ADD_EMAIL_EVERY = 40;

/** A fresh placeholder address: 24 random hex characters on the reserved domain. */
export function makeNoEmailAddress(randomHex: string): string {
  if (!/^[0-9a-f]{24,}$/.test(randomHex)) throw new Error("makeNoEmailAddress needs at least 24 random hex characters");
  return `${randomHex}@${NO_EMAIL_DOMAIN}`;
}

/**
 * True for any address that can't receive mail: every ".invalid" address, ours included.
 * "Forgot your password?" skips them, and they're never shown as someone's email.
 */
export function isNoEmailAddress(email: string | null | undefined): boolean {
  return typeof email === "string" && /\.invalid$/i.test(email.trim());
}

/** The email to show for an account, or null for an account without one. */
export function visibleEmail(email: string | null | undefined): string | null {
  return email && !isNoEmailAddress(email) ? email : null;
}

/**
 * Whether a sign-in entry is an email or a username. Usernames can't contain "@"
 * (lib/auth/username.ts), so anything with one is taken as an email.
 */
export function loginKind(entry: string): "email" | "username" {
  return entry.includes("@") ? "email" : "username";
}

/** A typed username tidied as the sign-up form tidies it, so " Ana  B " finds "Ana B". */
export function tidyUsername(entry: string): string {
  return entry.trim().replace(/\s+/g, " ");
}

/** A username as an exact, case-insensitive ILIKE pattern ("%" and "_" are taken literally). */
export function exactIlikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * The reminder to add an email, every 40 different questions, except where the
 * thank-you and donation note shows (100, 200, …) so there's never two notes at once.
 */
export function addEmailReminderDue(count: number | undefined, donateEvery = 100): boolean {
  return (
    count !== undefined && Number.isInteger(count) && count > 0 && count % ADD_EMAIL_EVERY === 0 && count % donateEvery !== 0
  );
}

/** The tick box beside an empty email on the sign-up form, and the reason it's required. */
export const NO_EMAIL_CONSENT =
  "I understand that without an email, a forgotten password can't be reset, and my account and its progress would be lost.";

export const NO_EMAIL_CONSENT_NEEDED =
  "Without an email, please tick the box to confirm you understand a forgotten password can't be reset.";

export const ADD_EMAIL_REMINDER_MESSAGE =
  "Your account has no email address, so if you ever forget your password there's no way back in, and your progress " +
  "would be lost. Adding an email on your Account page keeps it safe. It's never shown publicly.";

/** One answer for every failed sign-in, so it never reveals whether a username or email has an account. */
export const LOGIN_MISMATCH_MESSAGE = "That username or email and password don't match. Check them and try again.";

/** What's wrong with an email typed twice on the Account page, or null if it can be added. */
export function addEmailError(email: string, again: string): string | null {
  const a = email.trim();
  if (!a) return "Enter your email address.";
  if (a.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a)) return "That doesn't look like an email address.";
  if (isNoEmailAddress(a)) return "Please enter a real email address.";
  if (a.toLowerCase() !== again.trim().toLowerCase()) return "The two email addresses don't match.";
  return null;
}
