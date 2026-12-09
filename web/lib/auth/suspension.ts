/**
 * Suspended accounts (task 32.4, migration 0025). The database refuses every
 * public write from a suspended account with SQLSTATE "LMSUS"; these helpers turn
 * that into a message people can understand.
 */

/** The SQLSTATE that 0025_suspend_users.sql raises for a suspended account. */
export const SUSPENDED_CODE = "LMSUS";

export const SUSPENDED_MESSAGE =
  "Your account is suspended, so you can't add or change anything on LibreMedicine. See your Account page for how to get in touch.";

/** True when a database error is the suspension refusal. */
export function isSuspendedError(error: { code?: string | null } | null | undefined): boolean {
  return error?.code === SUSPENDED_CODE;
}

/** The suspension message for a suspension refusal, otherwise the given fallback. */
export function suspendedOr(error: { code?: string | null } | null | undefined, fallback: string): string {
  return isSuspendedError(error) ? SUSPENDED_MESSAGE : fallback;
}

export type SuspendProblem = string | null;

/** Checks an admin's suspend or unsuspend request before it reaches the database (which checks again). */
export function suspendProblem(input: {
  actorId: string;
  targetId: string;
  targetRole: string;
  suspend: boolean;
}): SuspendProblem {
  if (!input.targetId) return "That person wasn't found.";
  if (input.suspend && input.actorId === input.targetId) return "You can't suspend yourself.";
  if (input.suspend && input.targetRole === "admin") return "Admins can't be suspended. Change their role first.";
  return null;
}
