import { isReviewed, type Question } from "./types";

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

export type TopicSummary = { tag: string; label: string; total: number; unreviewed: number };

export function topicLabel(tag: string): string | undefined {
  return TOPICS.find((t) => t.tag === tag)?.label;
}

/** Questions tagged with a topic, sorted by id. */
export function questionsForTopic(questions: Question[], tag: string): Question[] {
  return questions.filter((q) => q.tags.includes(tag)).sort((a, b) => a.id.localeCompare(b.id));
}

/** Topics that have at least one question, with counts. */
export function topicSummaries(questions: Question[]): TopicSummary[] {
  return TOPICS.flatMap(({ tag, label }) => {
    const inTopic = questionsForTopic(questions, tag);
    if (inTopic.length === 0) return [];
    return [{ tag, label, total: inTopic.length, unreviewed: inTopic.filter((q) => !isReviewed(q)).length }];
  });
}

/** The topics a question belongs to, in TOPICS order. */
export function topicsOf(question: Question): { tag: string; label: string }[] {
  return TOPICS.filter((t) => question.tags.includes(t.tag));
}

/** The question after this one in a topic, or null if it is the last. */
export function nextInTopic(questions: Question[], tag: string, currentId: string): Question | null {
  const list = questionsForTopic(questions, tag);
  const index = list.findIndex((q) => q.id === currentId);
  if (index === -1 || index === list.length - 1) return null;
  return list[index + 1];
}
