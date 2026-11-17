import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCommunityQuality } from "./community";
import type { RatingStats } from "./wilson";

/** Rating totals for every rated question (public, cached; no personal data). */
export async function getRatingStats(): Promise<Map<string, RatingStats>> {
  return (await getCommunityQuality()).ratings;
}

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
