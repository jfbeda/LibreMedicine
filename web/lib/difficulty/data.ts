import { getAllQuestions } from "@/lib/questions/data";
import { estimateOf } from "@/lib/questions/types";
import { fetchAllPages } from "@/lib/supabase/paging";
import { createClient } from "@/lib/supabase/server";
import { priorLevel, replayElo, type FirstAttempt, type QuestionDifficulty } from "./elo";
import { sharedFor } from "./shared";

export type DifficultyData = {
  measured: Map<string, QuestionDifficulty>;
  votes: Map<string, { count: number; mean: number }>;
};

/** How long one replay is reused on a server instance (task 23.1). */
export const DIFFICULTY_REUSE_MS = 5 * 60 * 1000;

/**
 * Loads first attempts (pseudonymous) and vote totals, then replays Elo for every
 * question in the bank. `keep` is false if any of it couldn't be loaded.
 */
async function loadDifficulty(): Promise<{ value: DifficultyData; keep: boolean }> {
  const empty: DifficultyData = { measured: new Map(), votes: new Map() };
  try {
    const supabase = await createClient();
    const [questions, attemptsRes, votesRes] = await Promise.all([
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
      supabase.rpc("question_difficulty_votes"),
    ]);

    const votes = new Map<string, { count: number; mean: number }>();
    if (!votesRes.error && votesRes.data) {
      for (const v of votesRes.data as { question_id: string; votes: number; mean_level: number | string }[]) {
        votes.set(v.question_id, { count: v.votes, mean: Number(v.mean_level) });
      }
    }

    const priors = new Map(questions.map((q) => [q.id, priorLevel(estimateOf(q), votes.get(q.id))]));
    if (attemptsRes.error || !attemptsRes.data) return { value: { ...empty, votes }, keep: false };

    const attempts: FirstAttempt[] = (
      attemptsRes.data as { user_key: number; question_id: string; correct: boolean; created_at: string }[]
    ).map((a) => ({ userKey: a.user_key, questionId: a.question_id, correct: a.correct, createdAt: a.created_at }));

    return { value: { measured: replayElo(attempts, priors), votes }, keep: !votesRes.error };
  } catch {
    return { value: empty, keep: false };
  }
}

/**
 * Difficulty for every question: measured (Elo over first attempts) and vote totals.
 * Returns empty maps if the data isn't available yet.
 *
 * The replay reads every first attempt in the bank, so it used to slow down every
 * answer (task 23.1). It's now reused for DIFFICULTY_REUSE_MS on each server instance:
 * the totals are the same for everyone, and a few minutes' lag doesn't matter for a
 * difficulty level. A scheduled job that stores ratings is still in TODO.md (Parked).
 */
export const getDifficultyData: () => Promise<DifficultyData> = sharedFor(DIFFICULTY_REUSE_MS, loadDifficulty);
