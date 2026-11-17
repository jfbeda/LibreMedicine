/**
 * Community moderation: error reports act as flags. (Low ratings are handled by
 * web/lib/quality/ranking.ts.) Thresholds are logged in DECISIONS.md.
 */

/** Open reports from this many different people take a question out of rotation. */
export const WITHDRAW_AT_REPORTERS = 3;

/** True if enough different people have open error reports on a question. */
export function isWithdrawn(openReporters: number, threshold = WITHDRAW_AT_REPORTERS): boolean {
  return openReporters >= threshold;
}
