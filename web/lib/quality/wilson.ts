/**
 * Quality ranking (PLAN.md, "Quality"): rank questions by how confident we can be
 * that they're good, not by their average rating.
 *
 * Ratings are 1-5 stars. Each is mapped onto 0-1 ((stars - 1) / 4) and the
 * Wilson score interval's lower bound is taken at 95% confidence, treating the
 * mean as the observed proportion. Few ratings give a wide interval and a low
 * bound; many consistent ratings give a bound close to the mean.
 */

/** z for a two-sided 95% confidence interval. */
export const Z_95 = 1.959964;

/** Lower bound of the Wilson score interval for `positive` successes out of `total`. */
export function wilsonLowerBound(positive: number, total: number, z = Z_95): number {
  if (total === 0) return 0;
  if (positive < 0 || total < 0 || positive > total) {
    throw new RangeError(`Invalid counts: ${positive} positive out of ${total}`);
  }
  const p = positive / total;
  const z2 = z * z;
  const centre = p + z2 / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total));
  return Math.max(0, (centre - margin) / (1 + z2 / total));
}

/** 1 star -> 0, 3 stars -> 0.5, 5 stars -> 1. */
export function starsToFraction(stars: number): number {
  return (stars - 1) / 4;
}

export type RatingStats = { count: number; meanStars: number };

/** A question's quality score from its rating totals (0 when unrated). */
export function qualityScore({ count, meanStars }: RatingStats): number {
  if (count === 0) return 0;
  return wilsonLowerBound(starsToFraction(meanStars) * count, count);
}

/** Sorts questions best first by quality score; ties (including unrated) by id. */
export function rankByQuality<T extends { id: string }>(questions: T[], stats: Map<string, RatingStats>): T[] {
  const score = (id: string) => {
    const s = stats.get(id);
    return s ? qualityScore(s) : 0;
  };
  return [...questions].sort((a, b) => score(b.id) - score(a.id) || a.id.localeCompare(b.id));
}
