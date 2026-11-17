import { starsToFraction, type RatingStats } from "@/lib/quality/wilson";

/**
 * Community moderation rules: error reports act as flags, and consistently low
 * ratings flag a question for rewriting. Thresholds are logged in DECISIONS.md.
 */

/** Open reports from this many different people take a question out of rotation. */
export const WITHDRAW_AT_REPORTERS = 3;
/** Low-rated questions are flagged only after this many ratings... */
export const RETIRE_MIN_RATINGS = 20;
/** ...when their mean rating (on 0-1, from stars) is below this (0.4 ≈ 2.6 stars). */
export const RETIRE_BELOW_FRACTION = 0.4;

/** True if enough different people have open error reports on a question. */
export function isWithdrawn(openReporters: number, threshold = WITHDRAW_AT_REPORTERS): boolean {
  return openReporters >= threshold;
}

/** True if a question has stayed low-rated across many ratings. */
export function shouldFlagForRetirement(stats: RatingStats | undefined): boolean {
  if (!stats || stats.count < RETIRE_MIN_RATINGS) return false;
  return starsToFraction(stats.meanStars) < RETIRE_BELOW_FRACTION;
}
