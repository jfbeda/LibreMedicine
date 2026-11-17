import { starsToFraction, type RatingStats } from "@/lib/quality/wilson";

/**
 * Automatic re-review rules (PLAN.md, "Medical accuracy" and "Quality").
 * Thresholds are logged in DECISIONS.md; tune them here.
 */

/** A reviewed question comes back for checking after this many days. */
export const REVIEW_MAX_AGE_DAYS = 365;
/** Open reports from this many different people take a question out of rotation. */
export const WITHDRAW_AT_REPORTERS = 3;
/** Low-rated questions are flagged only after this many ratings... */
export const RETIRE_MIN_RATINGS = 20;
/** ...when their mean rating (on 0-1, from stars) is below this (0.4 ≈ 2.6 stars). */
export const RETIRE_BELOW_FRACTION = 0.4;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days between two YYYY-MM-DD dates (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

/** True if a reviewed question's last review is too old. Unreviewed questions are never "due". */
export function isReviewDue(lastReviewed: string | null, today: string, maxAgeDays = REVIEW_MAX_AGE_DAYS): boolean {
  if (!lastReviewed) return false;
  return daysBetween(lastReviewed, today) > maxAgeDays;
}

/** True if enough different people have open error reports on a question. */
export function isWithdrawn(openReporters: number, threshold = WITHDRAW_AT_REPORTERS): boolean {
  return openReporters >= threshold;
}

/** True if a question has stayed low-rated across many ratings. */
export function shouldFlagForRetirement(stats: RatingStats | undefined): boolean {
  if (!stats || stats.count < RETIRE_MIN_RATINGS) return false;
  return starsToFraction(stats.meanStars) < RETIRE_BELOW_FRACTION;
}
