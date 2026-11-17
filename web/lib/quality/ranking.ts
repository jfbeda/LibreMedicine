import { qualityScore, starsToFraction, type RatingStats } from "./wilson";

/**
 * Progressive downvoting (task 16.4). Poor questions sink:
 *   normal  -> shown as usual
 *   less    -> after enough low ratings, shown less often in practice
 *   hidden  -> after many very low ratings, left out of practice and topic lists
 * Thresholds are logged in DECISIONS.md; tune them here.
 */

/** "Shown less" needs this many ratings... */
export const LESS_MIN_RATINGS = 10;
/** ...averaging below this on 0-1 (0.4 ≈ 2.6 stars). */
export const LESS_BELOW_FRACTION = 0.4;
/** "Hidden" needs this many ratings... */
export const HIDE_MIN_RATINGS = 20;
/** ...averaging below this on 0-1 (0.25 = 2 stars). */
export const HIDE_BELOW_FRACTION = 0.25;
/** How much less often a "less" question comes up in a random practice session. */
export const LESS_WEIGHT = 0.25;
/** Questions with fewer ratings than this rank in the middle, so new questions get seen. */
export const NEW_MIN_RATINGS = 3;
export const NEW_QUESTION_SCORE = 0.5;

export type Visibility = "normal" | "less" | "hidden";

/** Where a question stands, from its ratings. `keepVisible` is an admin override. */
export function visibilityOf(stats: RatingStats | undefined, keepVisible = false): Visibility {
  if (!stats || keepVisible) return "normal";
  const fraction = starsToFraction(stats.meanStars);
  if (stats.count >= HIDE_MIN_RATINGS && fraction < HIDE_BELOW_FRACTION) return "hidden";
  if (stats.count >= LESS_MIN_RATINGS && fraction < LESS_BELOW_FRACTION) return "less";
  return "normal";
}

/** Ranking score (0-1): Wilson lower bound once rated, a middle score while new. */
export function rankScore(stats: RatingStats | undefined): number {
  if (!stats || stats.count < NEW_MIN_RATINGS) return NEW_QUESTION_SCORE;
  return qualityScore(stats);
}

/** Best first by rank score; ties by id. */
export function rankQuestions<T extends { id: string }>(items: T[], stats: Map<string, RatingStats>): T[] {
  return [...items].sort((a, b) => rankScore(stats.get(b.id)) - rankScore(stats.get(a.id)) || a.id.localeCompare(b.id));
}

/**
 * Random order where items with a lower weight tend to come later (weighted random
 * sampling without replacement, Efraimidis–Spirakis). Weight 0 items are dropped.
 */
export function weightedShuffle<T>(items: T[], weight: (item: T) => number, random: () => number): T[] {
  return items
    .map((item) => ({ item, w: weight(item) }))
    .filter((x) => x.w > 0)
    .map((x) => ({ item: x.item, key: Math.pow(random(), 1 / x.w) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.item);
}

/** Practice weight for a question: 1 normally, less if downvoted, 0 if hidden. */
export function practiceWeight(visibility: Visibility): number {
  return visibility === "hidden" ? 0 : visibility === "less" ? LESS_WEIGHT : 1;
}
