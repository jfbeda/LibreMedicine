import { isAutoTag, isHiddenTag, tagLabel, type TagCount } from "./tags";
import type { Question } from "./types";

/**
 * Topics are ordinary tags (task 23.2): there's no separate list of specialties. A
 * specialty is just a tag like `paediatrics`, and the most used tags come first.
 */

/** How many tags the Topics page shows before "Browse all tags". */
export const TOP_TAGS_LIMIT = 24;

/** How many tags Practise shows before "More tags" (fewer, as each is a checkbox row on a phone). */
export const PRACTICE_TOP_TAGS = 12;

export type TopicSummary = { tag: string; label: string; total: number };

/** Questions with a tag, sorted by id. */
export function questionsForTopic(questions: Question[], tag: string): Question[] {
  return questions.filter((q) => q.tags.includes(tag)).sort((a, b) => a.id.localeCompare(b.id));
}

/** Every tag that isn't automatic, most used first (then by name), with labels. */
export function tagSummaries(counts: TagCount[]): TopicSummary[] {
  return counts
    .filter((c) => !isAutoTag(c.tag) && c.count > 0)
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map((c) => ({ tag: c.tag, label: tagLabel(c.tag), total: c.count }));
}

/** The most used tags, for the Topics page. */
export function topTagSummaries(counts: TagCount[], limit = TOP_TAGS_LIMIT): TopicSummary[] {
  return tagSummaries(counts).slice(0, limit);
}

/**
 * Practise's tag groups: "Your tags" (followed tags that have questions, in the order
 * they were followed, task 20.8), then the most used other tags, then every other tag
 * under "More tags". No tag appears twice.
 */
export function practiceSections(
  counts: TagCount[],
  follows: string[],
  limit = PRACTICE_TOP_TAGS,
): { yourTags: TopicSummary[]; topTags: TopicSummary[]; moreTags: TopicSummary[] } {
  const all = tagSummaries(counts);
  const byTag = new Map(all.map((t) => [t.tag, t]));
  const yourTags = [...new Set(follows)].flatMap((tag) => byTag.get(tag) ?? []);
  const followed = new Set(yourTags.map((t) => t.tag));
  const rest = all.filter((t) => !followed.has(t.tag));
  return { yourTags, topTags: rest.slice(0, limit), moreTags: rest.slice(limit) };
}

/**
 * The tag to tick on Practise when arriving from a tag page (`/practice?tag=x`, task 20.5):
 * null if it isn't a tag in the bank. Every tag now has a box on the form (under "More
 * tags" if it isn't among the most used), so it's just ticked where it is.
 */
export function practicePreselect(tag: string | undefined, counts: TagCount[]): TopicSummary | null {
  if (!tag || isAutoTag(tag)) return null;
  return tagSummaries(counts).find((t) => t.tag === tag) ?? null;
}

/**
 * A question's tags with labels, as the writer listed them, leaving out automatic tags
 * like needs-reference. Used to follow whichever tag the reader came from (task 20.2).
 */
export function tagsOf(question: Question): { tag: string; label: string }[] {
  return question.tags.filter((t) => !isAutoTag(t) && !isHiddenTag(t)).map((tag) => ({ tag, label: tagLabel(tag) }));
}

/**
 * The question's first tag, as the writer listed it, for lists where it's safe to name
 * (after answering, or the writer's own questions). Never shown before answering: a
 * condition tag could give the answer away.
 */
export function firstTagOf(question: Question): { tag: string; label: string } | undefined {
  return tagsOf(question)[0];
}

/** The question after this one in a topic, or null if it is the last. */
export function nextInTopic(questions: Question[], tag: string, currentId: string): Question | null {
  const list = questionsForTopic(questions, tag);
  const index = list.findIndex((q) => q.id === currentId);
  if (index === -1 || index === list.length - 1) return null;
  return list[index + 1];
}
