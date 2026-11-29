import { isAutoTag, tagCounts, type TagCount } from "./tags";
import type { Question } from "./types";

export const MY_TOP_TAGS = 5;

/**
 * The top of My questions (24.11): how many questions you've written, and the tags you
 * use most, each with how many of your questions carry it. Pass the same questions the
 * page lists. Automatic and hidden working tags (needs-reference, flag-for-deletion)
 * are left out; most used first, ties alphabetical; at most `limit`.
 */
export function mySummary(
  questions: Pick<Question, "tags">[],
  limit = MY_TOP_TAGS,
): { total: number; topTags: TagCount[] } {
  const counts = tagCounts(questions.map((q) => ({ tags: Array.isArray(q.tags) ? q.tags : [] }) as Question));
  return { total: questions.length, topTags: counts.filter((c) => !isAutoTag(c.tag)).slice(0, limit) };
}
