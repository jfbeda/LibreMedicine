import { cacheLife, cacheTag } from "next/cache";
import { isWithdrawn } from "@/lib/moderation/flags";
import type { Question } from "@/lib/questions/types";
import { createPublicClient } from "@/lib/supabase/public";
import { visibilityOf, type Visibility } from "./ranking";
import type { RatingStats } from "./wilson";

/** Cache tag for ratings, reports and overrides. Rating or reporting calls updateTag(QUALITY_TAG). */
export const QUALITY_TAG = "quality";

type Raw = {
  ratings: [string, RatingStats][];
  reporters: [string, number][];
  keepVisible: string[];
};

/** Rating totals, open-report counts and keep-visible overrides (all public, no personal data). */
async function getRaw(): Promise<Raw> {
  "use cache";
  cacheTag(QUALITY_TAG);
  cacheLife("minutes");
  const empty: Raw = { ratings: [], reporters: [], keepVisible: [] };
  const supabase = createPublicClient();
  if (!supabase) return empty;
  try {
    const [ratings, reports, overrides] = await Promise.all([
      supabase.rpc("question_rating_stats"),
      supabase.rpc("question_open_reports"),
      supabase.from("question_moderation").select("question_id, keep_visible"),
    ]);
    return {
      ratings: (ratings.data ?? []).map((r) => [r.question_id, { count: r.ratings, meanStars: Number(r.mean_stars) }]),
      reporters: (reports.data ?? []).map((r) => [r.question_id, r.reporters]),
      keepVisible: (overrides.data ?? []).filter((o) => o.keep_visible).map((o) => o.question_id),
    };
  } catch {
    return empty;
  }
}

export type CommunityQuality = {
  ratings: Map<string, RatingStats>;
  /** Out of rotation: open reports from enough different people. */
  withdrawn: Set<string>;
  keepVisible: Set<string>;
  visibility: (id: string) => Visibility;
};

/** Everything needed to rank and filter questions by community signals. */
export async function getCommunityQuality(): Promise<CommunityQuality> {
  const raw = await getRaw();
  const ratings = new Map(raw.ratings);
  const keepVisible = new Set(raw.keepVisible);
  const withdrawn = new Set(raw.reporters.filter(([, n]) => isWithdrawn(n)).map(([id]) => id));
  return {
    ratings,
    withdrawn,
    keepVisible,
    visibility: (id) => visibilityOf(ratings.get(id), keepVisible.has(id)),
  };
}

/** True if a question should be left out of practice and lists (hidden by ratings, or out of rotation). */
export function isOutOfBank(q: Pick<Question, "id">, c: CommunityQuality): boolean {
  return c.withdrawn.has(q.id) || c.visibility(q.id) === "hidden";
}
