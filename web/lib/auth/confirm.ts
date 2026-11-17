import { safeNextPath } from "./redirect";
import { START_PATH } from "./routes";

/** Email link types this site accepts at /auth/confirm. */
export const CONFIRM_TYPES = ["email", "signup", "magiclink", "recovery", "invite", "email_change"] as const;
export type ConfirmType = (typeof CONFIRM_TYPES)[number];

/**
 * Reads and checks the query string of an email confirmation link
 * (/auth/confirm?token_hash=...&type=email&next=/topics).
 * Returns null when the link is incomplete or has an unknown type.
 */
export function parseConfirmParams(
  params: URLSearchParams,
): { tokenHash: string; type: ConfirmType; next: string } | null {
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (!tokenHash || !type || !(CONFIRM_TYPES as readonly string[]).includes(type)) return null;
  const next = params.get("next");
  return { tokenHash, type: type as ConfirmType, next: next ? safeNextPath(next) : START_PATH };
}
