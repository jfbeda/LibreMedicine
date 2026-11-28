import { isAutoTag, tagLabel, type TagCount } from "./tags";
import type { Question } from "./types";

/**
 * Featured specialties: a short hand-picked list of ordinary tags, shown first on the
 * Topics and Practise pages and used to group progress (task 20.3). To feature a
 * tag, add it here. Every other tag still has its own page and can reach Top tags.
 */
export const FEATURED_TAGS: { tag: string; label: string }[] = [
  { tag: "cardiovascular", label: "Cardiovascular" },
  { tag: "respiratory", label: "Respiratory" },
  { tag: "gastroenterology", label: "Gastroenterology" },
  { tag: "endocrinology", label: "Endocrinology" },
  { tag: "renal", label: "Renal" },
  { tag: "neurology", label: "Neurology" },
  { tag: "psychiatry", label: "Psychiatry" },
  { tag: "paediatrics", label: "Paediatrics" },
  { tag: "obstetrics", label: "Obstetrics" },
  { tag: "gynaecology", label: "Gynaecology" },
  { tag: "emergency-medicine", label: "Emergency medicine" },
  { tag: "prescribing", label: "Prescribing" },
];

/** How many tags "Top tags" shows, and how many questions a tag needs to appear there. */
export const TOP_TAGS_LIMIT = 12;
export const TOP_TAGS_MIN_COUNT = 2;

export type TopicSummary = { tag: string; label: string; total: number };

/** Questions with a tag (any tag, not only featured ones), sorted by id. */
export function questionsForTopic(questions: Question[], tag: string): Question[] {
  return questions.filter((q) => q.tags.includes(tag)).sort((a, b) => a.id.localeCompare(b.id));
}

/** Featured specialties that have at least one question, in FEATURED_TAGS order, with counts. */
export function featuredSummaries(counts: TagCount[]): TopicSummary[] {
  const byTag = new Map(counts.map((c) => [c.tag, c.count]));
  return FEATURED_TAGS.flatMap(({ tag, label }) => {
    const total = byTag.get(tag) ?? 0;
    return total > 0 ? [{ tag, label, total }] : [];
  });
}

/**
 * The most used tags that aren't featured or automatic, with at least
 * TOP_TAGS_MIN_COUNT questions, most used first. Tags the community starts using
 * show up here without code changes.
 */
export function topTagSummaries(
  counts: TagCount[],
  limit = TOP_TAGS_LIMIT,
  minCount = TOP_TAGS_MIN_COUNT,
): TopicSummary[] {
  const featured = new Set(FEATURED_TAGS.map((t) => t.tag));
  return counts
    .filter((c) => !featured.has(c.tag) && !isAutoTag(c.tag) && c.count >= minCount)
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit)
    .map((c) => ({ tag: c.tag, label: tagLabel(c.tag), total: c.count }));
}

/**
 * Practise's groups with followed tags first (task 20.8): "Your tags" holds the followed
 * tags that have questions, in the order they were followed, and they're left out of
 * Specialties and Top tags so no box appears twice.
 */
export function practiceSections(
  counts: TagCount[],
  follows: string[],
): { yourTags: TopicSummary[]; specialties: TopicSummary[]; topTags: TopicSummary[] } {
  const { specialties, topTags } = topicSections(counts);
  const followed = new Set(follows);
  const yourTags = follows.flatMap((tag) => {
    const c = counts.find((x) => x.tag === tag);
    if (!c || isAutoTag(tag)) return [];
    const featured = FEATURED_TAGS.find((f) => f.tag === tag);
    return [{ tag, label: featured?.label ?? tagLabel(tag), total: c.count }];
  });
  return {
    yourTags,
    specialties: specialties.filter((t) => !followed.has(t.tag)),
    topTags: topTags.filter((t) => !followed.has(t.tag)),
  };
}

/** Both sections of the Topics page and the Practise form. */
export function topicSections(counts: TagCount[]): { specialties: TopicSummary[]; topTags: TopicSummary[] } {
  return { specialties: featuredSummaries(counts), topTags: topTagSummaries(counts) };
}

/**
 * The tag to tick on Practise when arriving from a tag page (`/practice?tag=x`, task 20.5):
 * null if it isn't a tag in the bank; `extra` when it's in neither Specialties nor Top tags,
 * so the form shows it as its own ticked box.
 */
export function practicePreselect(
  tag: string | undefined,
  counts: TagCount[],
  sections: { specialties: TopicSummary[]; topTags: TopicSummary[] },
): (TopicSummary & { extra: boolean }) | null {
  if (!tag || isAutoTag(tag)) return null;
  const count = counts.find((c) => c.tag === tag);
  if (!count) return null;
  const inGroups = [...sections.specialties, ...sections.topTags].find((t) => t.tag === tag);
  return inGroups ? { ...inGroups, extra: false } : { tag, label: tagLabel(tag), total: count.count, extra: true };
}

/** The featured specialties a question belongs to, in FEATURED_TAGS order. */
export function topicsOf(question: Question): { tag: string; label: string }[] {
  return FEATURED_TAGS.filter((t) => question.tags.includes(t.tag));
}

/**
 * All of a question's tags with labels: featured specialties first (in FEATURED_TAGS
 * order), then its other tags as written, leaving out automatic tags like
 * needs-reference. Used to follow whichever tag the reader came from (task 20.2).
 */
export function tagsOf(question: Question): { tag: string; label: string; featured: boolean }[] {
  const featured = topicsOf(question).map((t) => ({ ...t, featured: true }));
  const others = question.tags
    .filter((t) => !isAutoTag(t) && !featured.some((f) => f.tag === t))
    .map((tag) => ({ tag, label: tagLabel(tag), featured: false }));
  return [...featured, ...others];
}

/** The question after this one in a topic, or null if it is the last. */
export function nextInTopic(questions: Question[], tag: string, currentId: string): Question | null {
  const list = questionsForTopic(questions, tag);
  const index = list.findIndex((q) => q.id === currentId);
  if (index === -1 || index === list.length - 1) return null;
  return list[index + 1];
}
