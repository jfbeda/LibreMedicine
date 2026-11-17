import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { RatingStats } from "./wilson";

/**
 * Rating totals for every rated question (from question_rating_stats(), no personal data).
 * Returns an empty map if ratings aren't available yet. Reads the session: use inside Suspense.
 */
export const getRatingStats = cache(async (): Promise<Map<string, RatingStats>> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("question_rating_stats");
    if (error || !data) return new Map();
    return new Map(
      (data as { question_id: string; ratings: number; mean_stars: number | string }[]).map((r) => [
        r.question_id,
        { count: r.ratings, meanStars: Number(r.mean_stars) },
      ]),
    );
  } catch {
    return new Map();
  }
});

/** Shared answer totals per question (from question_stats(), each person's first attempt; no personal data). */
export const getAnswerStats = cache(async (): Promise<Map<string, { people: number; correct: number }>> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("question_stats");
    if (error || !data) return new Map();
    return new Map(data.map((r) => [r.question_id, { people: r.people, correct: r.correct }]));
  } catch {
    return new Map();
  }
});
