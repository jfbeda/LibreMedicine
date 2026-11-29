import { isAutoTag, isHiddenTag } from "./tags";
import type { Question } from "./types";

/** One row of the Questions page (24.10). */
export type AnsweredRow = {
  id: string;
  /** The start of the stem, on one line. */
  preview: string;
  /** The writer's tags (automatic and hidden working tags left out). */
  tags: string[];
  /** People who've answered it (each person once), or null when the totals aren't available. */
  people: number | null;
  /** True if the signed-in person has answered it before (25.3). */
  answered: boolean;
};

/** The start of a stem as one line, cut at a word boundary with "…" if it's long. */
export function stemPreview(stem: string, max = 120): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max).replace(/\s+\S*$/, "");
  return `${cut || flat.slice(0, max)}…`;
}

/**
 * The Questions page's list: pass the questions people can see (hidden, out-of-rotation
 * and deleted ones already left out) and the answer totals. Most answered first, ties
 * by id; questions nobody has answered count as 0. Without totals (null), the list is
 * in id order with no counts.
 */
export function mostAnswered(
  questions: Question[],
  stats: ReadonlyMap<string, { people: number }> | null,
  /** Questions the signed-in person has answered (25.3); empty when logged out. */
  answered: ReadonlySet<string> = new Set(),
): AnsweredRow[] {
  const rows = questions.map((q) => ({
    id: q.id,
    preview: stemPreview(q.stem),
    tags: q.tags.filter((t) => !isAutoTag(t) && !isHiddenTag(t)),
    people: stats ? (stats.get(q.id)?.people ?? 0) : null,
    answered: answered.has(q.id),
  }));
  return rows.sort((a, b) => (b.people ?? 0) - (a.people ?? 0) || a.id.localeCompare(b.id));
}
