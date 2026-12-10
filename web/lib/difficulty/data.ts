import { getAllQuestions } from "@/lib/questions/data";
import { estimateOf, optionEntries } from "@/lib/questions/types";
import { fetchAllPages } from "@/lib/supabase/paging";
import { createClient } from "@/lib/supabase/server";
import { guessChance, replayEloWithUsers, type FirstAttempt, type QuestionDifficulty, type UserRating } from "./elo";
import { sharedFor } from "./shared";

export type DifficultyData = {
  measured: Map<string, QuestionDifficulty>;
  /** Everyone's rating after the replay, with no way back to who they are, for exam mode's curve (39.14). */
  users: UserRating[];
};

/** How long one replay is reused on a server instance (task 23.1). */
export const DIFFICULTY_REUSE_MS = 5 * 60 * 1000;

/**
 * Loads first attempts (pseudonymous), then replays Elo for every
 * question in the bank. `keep` is false if any of it couldn't be loaded.
 */
async function loadDifficulty(): Promise<{ value: DifficultyData; keep: boolean }> {
  const empty: DifficultyData = { measured: new Map(), users: [] };
  try {
    const supabase = await createClient();
    const [questions, attemptsRes] = await Promise.all([
      getAllQuestions(),
      // In pages (23.5): the API returns at most "Max rows" (1,000 by default) per request,
      // functions included. The order makes pages stable: (question_id, user_key) is unique.
      fetchAllPages((from, to) =>
        supabase
          .rpc("first_attempts_for_difficulty")
          .order("created_at")
          .order("question_id")
          .order("user_key")
          .range(from, to),
      ),
    ]);

    const priors = new Map(questions.map((q) => [q.id, estimateOf(q)]));
    const guesses = new Map(questions.map((q) => [q.id, guessChance(optionEntries(q).length)]));
    if (attemptsRes.error || !attemptsRes.data) return { value: empty, keep: false };

    const attempts: FirstAttempt[] = (
      attemptsRes.data as { user_key: number; question_id: string; correct: boolean; created_at: string }[]
    ).map((a) => ({ userKey: a.user_key, questionId: a.question_id, correct: a.correct, createdAt: a.created_at }));

    const { questions: measured, users } = replayEloWithUsers(attempts, priors, guesses);
    return { value: { measured, users: [...users.values()] }, keep: true };
  } catch {
    return { value: empty, keep: false };
  }
}

/**
 * Difficulty for every question, measured by Elo over first attempts.
 * Returns empty maps if the data isn't available yet.
 *
 * The replay reads every first attempt in the bank, so it used to slow down every
 * answer (task 23.1). It's now reused for DIFFICULTY_REUSE_MS on each server instance:
 * the totals are the same for everyone, and a few minutes' lag doesn't matter for a
 * difficulty level. A scheduled job that stores ratings is still in TODO.md (Parked).
 */
export const getDifficultyData: () => Promise<DifficultyData> = sharedFor(DIFFICULTY_REUSE_MS, loadDifficulty);
