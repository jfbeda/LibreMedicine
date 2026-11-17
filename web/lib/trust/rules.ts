/**
 * Trust levels (PLAN.md, "Trust levels"; decision D5).
 *
 * - "contributor" is earned automatically with a first accepted question (a credit, not a gate;
 *   done by a database trigger).
 * - "reviewer" is never automatic: medical accuracy depends on it. A user who meets the bar
 *   below is SUGGESTED to admins, who decide. The owner's allowlist (D5) still works:
 *   admins can make anyone a reviewer.
 */

export const REVIEWER_MIN_ACCEPTED = 5;
export const REVIEWER_MIN_UPHELD_REPORTS = 3;
export const REVIEWER_MIN_REPORT_ACCURACY = 0.75;

export const ROLES = ["user", "contributor", "reviewer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export type TrustStats = {
  acceptedQuestions: number;
  upheldReports: number; // reports a reviewer marked resolved
  dismissedReports: number;
};

/** Share of a user's closed reports that were upheld (0 when none are closed). */
export function reportAccuracy(s: TrustStats): number {
  const closed = s.upheldReports + s.dismissedReports;
  return closed === 0 ? 0 : s.upheldReports / closed;
}

/** What's still missing before a user is suggested as a reviewer (empty = meets the bar). */
export function reviewerGaps(s: TrustStats): string[] {
  const gaps: string[] = [];
  if (s.acceptedQuestions < REVIEWER_MIN_ACCEPTED) {
    gaps.push(`${REVIEWER_MIN_ACCEPTED - s.acceptedQuestions} more accepted question(s)`);
  }
  if (s.upheldReports < REVIEWER_MIN_UPHELD_REPORTS) {
    gaps.push(`${REVIEWER_MIN_UPHELD_REPORTS - s.upheldReports} more upheld error report(s)`);
  }
  if (s.upheldReports + s.dismissedReports > 0 && reportAccuracy(s) < REVIEWER_MIN_REPORT_ACCURACY) {
    gaps.push(`report accuracy of at least ${Math.round(REVIEWER_MIN_REPORT_ACCURACY * 100)}%`);
  }
  return gaps;
}

/** True if this user should be suggested to admins as a reviewer. */
export function suggestReviewer(role: Role, s: TrustStats): boolean {
  return (role === "user" || role === "contributor") && reviewerGaps(s).length === 0;
}

/** Whether an admin may set `targetRole` on a user. Admins can't demote themselves (no lock-out). */
export function canChangeRole(opts: { actorId: string; targetId: string; targetRole: string }): string | null {
  if (!ROLES.includes(opts.targetRole as Role)) return "That isn't a valid role.";
  if (opts.actorId === opts.targetId && opts.targetRole !== "admin") {
    return "You can't remove your own admin role. Ask another admin.";
  }
  return null;
}
