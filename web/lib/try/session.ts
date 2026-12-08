import { decodeSession, encodeSession } from "@/lib/practice/session";
import { rankScore } from "@/lib/quality/ranking";
import type { RatingStats } from "@/lib/quality/wilson";

/**
 * "Try 10 questions without signing up" (26.2). Nothing is saved: the questions, where
 * you are and how many you've got right all live in the URL, as practice sessions do:
 *   /try                      -> a fresh session, on question 1
 *   /try?q=<id>.<id>…&n=3&c=2 -> question 4 (n counts from 0), 2 right so far
 *   n equal to the number of questions -> the score and the sign-up prompt.
 * The score is only ever shown back to the same visitor, so changing the URL harms nobody.
 */

export const TRY_COUNT = 10;

/** A stable mixing number for an id (FNV-1a), used to break ties without clustering by topic. */
function idHash(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * The questions to try: the best rated first (the same ranking score as elsewhere, so
 * questions with few ratings sit in the middle). Ties, which is every question while
 * ratings are few, are broken by a fixed hash of the id rather than alphabetically,
 * so the ten aren't all from one topic (ids start with the topic). Pass only listed
 * questions (not hidden, out of rotation or deleted).
 */
export function pickTryQuestions(
  questions: { id: string }[],
  ratings: Map<string, RatingStats>,
  count = TRY_COUNT,
): string[] {
  return [...questions]
    .sort(
      (a, b) =>
        rankScore(ratings.get(b.id)) - rankScore(ratings.get(a.id)) ||
        idHash(a.id) - idHash(b.id) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, count)
    .map((q) => q.id);
}

export type TryState = { ids: string[]; index: number; correct: number };

/**
 * Reads the URL. `known` is the set of listed ids; unknown or repeated ids are dropped.
 * Returns null when there's no usable session, so the page starts a fresh one.
 */
export function parseTryState(
  params: { q?: string; n?: string; c?: string },
  known: Set<string>,
): TryState | null {
  const ids = decodeSession(params.q, known).slice(0, TRY_COUNT);
  if (ids.length === 0) return null;
  const index = clampInt(params.n, 0, ids.length);
  const correct = clampInt(params.c, 0, index);
  return { ids, index, correct };
}

function clampInt(value: string | undefined, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n)) return min;
  return Math.min(Math.max(n, min), max);
}

/** The link to the next step after answering the current question. */
export function nextTryHref(state: TryState, answeredCorrectly: boolean): string {
  return tryHref(state.ids, state.index + 1, state.correct + (answeredCorrectly ? 1 : 0));
}

export function tryHref(ids: string[], index: number, correct: number): string {
  const params = new URLSearchParams({ q: encodeSession(ids), n: String(index), c: String(correct) });
  return `/try?${params.toString()}`;
}

/** True once every question has been answered. */
export function isTryFinished(state: TryState): boolean {
  return state.index >= state.ids.length;
}
