import { cache } from "react";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";
import { priorLevel, replayElo, type FirstAttempt, type QuestionDifficulty } from "./elo";

export type DifficultyData = {
  measured: Map<string, QuestionDifficulty>;
  votes: Map<string, { count: number; mean: number }>;
};

/**
 * Loads first attempts (pseudonymous) and vote totals, then replays Elo for every
 * question. Returns empty maps if the data isn't available yet. Cached per request.
 *
 * This replays all first attempts on each call: fine at early scale. When the bank
 * grows, move it to a scheduled job that stores ratings (see TODO.md Parked).
 */
export const getDifficultyData = cache(async (questions: Question[]): Promise<DifficultyData> => {
  const empty: DifficultyData = { measured: new Map(), votes: new Map() };
  try {
    const supabase = await createClient();
    const [attemptsRes, votesRes] = await Promise.all([
      supabase.rpc("first_attempts_for_difficulty"),
      supabase.rpc("question_difficulty_votes"),
    ]);

    const votes = new Map<string, { count: number; mean: number }>();
    if (!votesRes.error && votesRes.data) {
      for (const v of votesRes.data as { question_id: string; votes: number; mean_level: number | string }[]) {
        votes.set(v.question_id, { count: v.votes, mean: Number(v.mean_level) });
      }
    }

    const priors = new Map(questions.map((q) => [q.id, priorLevel(q.difficulty_estimate, votes.get(q.id))]));
    if (attemptsRes.error || !attemptsRes.data) return { ...empty, votes };

    const attempts: FirstAttempt[] = (
      attemptsRes.data as { user_key: number; question_id: string; correct: boolean; created_at: string }[]
    ).map((a) => ({ userKey: a.user_key, questionId: a.question_id, correct: a.correct, createdAt: a.created_at }));

    return { measured: replayElo(attempts, priors), votes };
  } catch {
    return empty;
  }
});
