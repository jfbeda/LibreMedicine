/**
 * Restoring an old version (task 21.5): anyone signed in may do it once migration
 * 0015 has run; before that, only admins (as in 16.3), so nothing breaks.
 */

export const MAX_RESTORE_SUMMARY = 300;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

/** The summary a restore starts with, e.g. "Restored the version from 3 Dec 2026". */
export function restoreSummary(versionCreatedAt: string): string {
  const date = new Date(versionCreatedAt);
  return Number.isNaN(date.getTime()) ? "Restored an earlier version" : `Restored the version from ${day.format(date)}`;
}

/** Who may restore: admins always; anyone signed in once the database allows it (0015). */
export function canRestore(user: { signedIn: boolean; admin: boolean }, restoreForAll: boolean): boolean {
  return user.signedIn && (user.admin || restoreForAll);
}

/** Problems with a restore summary; empty means fine. (An empty one falls back to "Restored version N".) */
export function restoreSummaryProblems(summary: string): string[] {
  return summary.trim().length > MAX_RESTORE_SUMMARY
    ? [`Keep the summary under ${MAX_RESTORE_SUMMARY + 1} characters.`]
    : [];
}
