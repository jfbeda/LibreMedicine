/**
 * Difficulty from answers (PLAN.md, "Difficulty"), Elo-style.
 *
 * Every question and every user has a rating. When a user answers a question,
 * the expected chance of a correct answer is
 *     E = 1 / (1 + 10^((questionRating - userRating) / 400))
 * and both ratings move by K * (result - E): a right answer moves the user up
 * and the question down, a wrong answer the reverse. A question that strong
 * users get wrong therefore rises in difficulty; one everyone gets right falls.
 *
 * Only each user's FIRST attempt at a question is replayed (retries would skew
 * it), in time order. Attempts are saved only for signed-in people, so it's their
 * first answers alone. A question starts from the author's 1-5 estimate; once
 * enough people have answered, the measured level replaces it. (Readers' "how hard
 * was this?" votes were dropped in 33.9.)
 */

export const USER_START = 1500;
/** Rating distance between neighbouring difficulty levels (1 = very easy ... 5 = very hard). */
export const LEVEL_STEP = 200;
/** People needed before the measured difficulty is shown instead of the estimate. */
export const MIN_PEOPLE_FOR_MEASURED = 20;
/** How far a person's own rating moves on each answer. */
export const USER_K = 32;

export function levelToRating(level: number): number {
  return USER_START + (level - 3) * LEVEL_STEP;
}

/** Rating back to the 1-5 scale, clamped and rounded to one decimal place. */
export function ratingToLevel(rating: number): number {
  const level = 3 + (rating - USER_START) / LEVEL_STEP;
  return Math.round(Math.min(5, Math.max(1, level)) * 10) / 10;
}

/** Chance that a user with `userRating` answers a question with `questionRating` correctly. */
export function expectedCorrect(userRating: number, questionRating: number): number {
  return 1 / (1 + 10 ** ((questionRating - userRating) / 400));
}

/** Question K-factor: moves fast at first, then settles as evidence builds. */
export function questionK(answersSoFar: number): number {
  return Math.max(8, 40 / (1 + answersSoFar / 20));
}

export type FirstAttempt = { userKey: number; questionId: string; correct: boolean; createdAt: string };

export type QuestionDifficulty = { rating: number; people: number };

/**
 * Replays first attempts in time order and returns each question's rating and
 * how many people answered it. `priors` gives each question's starting level.
 * Questions without a prior start at level 3.
 */
export function replayElo(attempts: FirstAttempt[], priors: Map<string, number>): Map<string, QuestionDifficulty> {
  const questions = new Map<string, QuestionDifficulty>();
  const users = new Map<number, number>();
  for (const [id, level] of priors) questions.set(id, { rating: levelToRating(level), people: 0 });

  const ordered = [...attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const a of ordered) {
    const q = questions.get(a.questionId) ?? { rating: levelToRating(3), people: 0 };
    const userRating = users.get(a.userKey) ?? USER_START;
    const surprise = (a.correct ? 1 : 0) - expectedCorrect(userRating, q.rating);
    users.set(a.userKey, userRating + USER_K * surprise);
    questions.set(a.questionId, { rating: q.rating - questionK(q.people) * surprise, people: q.people + 1 });
  }
  return questions;
}

export type DifficultyDisplay =
  | { kind: "measured"; level: number; people: number }
  | { kind: "estimate"; level: number; people: number };

/** What to show: the measured level once enough people have answered, otherwise the estimate. */
export function difficultyDisplay(
  authorEstimate: number,
  measured: QuestionDifficulty | undefined,
): DifficultyDisplay {
  const people = measured?.people ?? 0;
  if (measured && people >= MIN_PEOPLE_FOR_MEASURED) {
    return { kind: "measured", level: ratingToLevel(measured.rating), people };
  }
  return { kind: "estimate", level: Math.round(authorEstimate * 10) / 10, people };
}
