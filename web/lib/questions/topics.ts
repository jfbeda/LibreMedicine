import { isAutoTag, tagLabel } from "./tags";
import type { Question } from "./types";

/**
 * Specialty tags shown in the topic browser, in display order.
 * Other tags (e.g. "asthma", "investigations") stay on the question but are not topics.
 * To add a topic, add its tag here.
 */
export const TOPICS: { tag: string; label: string }[] = [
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

export type TopicSummary = { tag: string; label: string; total: number };

/** Questions with a tag (any tag, not only featured ones), sorted by id. */
export function questionsForTopic(questions: Question[], tag: string): Question[] {
  return questions.filter((q) => q.tags.includes(tag)).sort((a, b) => a.id.localeCompare(b.id));
}

/** Topics that have at least one question, with counts. */
export function topicSummaries(questions: Question[]): TopicSummary[] {
  return TOPICS.flatMap(({ tag, label }) => {
    const inTopic = questionsForTopic(questions, tag);
    if (inTopic.length === 0) return [];
    return [{ tag, label, total: inTopic.length }];
  });
}

/** The topics a question belongs to, in TOPICS order. */
export function topicsOf(question: Question): { tag: string; label: string }[] {
  return TOPICS.filter((t) => question.tags.includes(t.tag));
}

/**
 * All of a question's tags with labels: featured specialties first (in TOPICS order),
 * then its other tags as written, leaving out automatic tags like needs-reference.
 * Used to follow whichever tag the reader came from (task 20.2).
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
