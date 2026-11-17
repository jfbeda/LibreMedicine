/** Share of answers after which we ask for a rating ("sometimes", PLAN.md). */
export const RATING_PROMPT_CHANCE = 1 / 3;

/** Whether to ask for a rating: never if already rated, otherwise by chance. `roll` is in [0, 1). */
export function shouldAskForRating(alreadyRated: boolean, roll: number): boolean {
  return !alreadyRated && roll < RATING_PROMPT_CHANCE;
}

/** Checks a submitted rating. Returns null if invalid. */
export function parseRating(input: {
  stars: unknown;
  unclear?: unknown;
  unhelpfulExplanation?: unknown;
}): { stars: number; unclear: boolean; unhelpfulExplanation: boolean } | null {
  const stars = Number(input.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return null;
  return { stars, unclear: input.unclear === true, unhelpfulExplanation: input.unhelpfulExplanation === true };
}
