/**
 * Deleting your own account (28.4): the typed confirmation and the messages, kept pure
 * so they're unit tested. The deletion itself is delete_my_account() (migration 0024).
 */
export const DELETE_CONFIRMATION = "DELETE";

/**
 * True if the person typed DELETE. Spaces around it and letter case are ignored, because
 * phone keyboards often capitalise only the first letter; the word itself must match.
 */
export function isDeleteConfirmed(typed: string): boolean {
  return typed.trim().toUpperCase() === DELETE_CONFIRMATION;
}

/** Postgres/PostgREST codes for "that function doesn't exist" (before migration 0024 runs). */
const NO_SUCH_FUNCTION = new Set(["42883", "PGRST202"]);

/** What to tell the person when the database refuses or fails. */
export function deleteAccountError(error: { code?: string; message?: string }): string {
  if (error.code && NO_SUCH_FUNCTION.has(error.code)) {
    return "Deleting your account here isn't switched on yet. Please email us instead (below) and we'll do it.";
  }
  if (error.message?.startsWith("You are the only admin")) {
    return "You're the only admin. Make someone else an admin on the People page before deleting your account.";
  }
  return "Your account couldn't be deleted just now. Please try again, or email us (below).";
}
