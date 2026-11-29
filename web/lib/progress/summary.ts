import { isAutoTag, isHiddenTag, tagLabel } from "@/lib/questions/tags";
import type { Question } from "@/lib/questions/types";

export type Attempt = {
  question_id: string;
  chosen: string;
  correct: boolean;
  created_at: string;
};

export type TopicProgress = {
  tag: string;
  label: string;
  total: number; // questions in the topic
  answered: number; // different questions attempted
  correct: number; // of those, latest attempt right
};

export type ProgressSummary = {
  answered: number;
  correct: number;
  /** Your most answered tags (20.9, 23.2), weakest first. Replaces the old specialty groups. */
  tags: TopicProgress[];
  revisit: Question[]; // latest attempt wrong, most recent first
  recent: { attempt: Attempt; question: Question | undefined }[]; // newest first
};

/** The most recent attempt at each question (attempts may be in any order). */
export function latestAttempts(attempts: Attempt[]): Map<string, Attempt> {
  const latest = new Map<string, Attempt>();
  for (const a of attempts) {
    const current = latest.get(a.question_id);
    if (!current || a.created_at > current.created_at) latest.set(a.question_id, a);
  }
  return latest;
}

export function accuracy(t: { answered: number; correct: number }): number {
  return t.answered === 0 ? 0 : t.correct / t.answered;
}

/** Progress for one topic from the latest attempts. */
export function topicProgress(
  questions: Question[],
  latest: Map<string, Attempt>,
  topic: { tag: string; label: string },
): TopicProgress {
  const inTopic = questions.filter((q) => q.tags.includes(topic.tag));
  const tried = inTopic.map((q) => latest.get(q.id)).filter((a): a is Attempt => a !== undefined);
  return {
    ...topic,
    total: inTopic.length,
    answered: tried.length,
    correct: tried.filter((a) => a.correct).length,
  };
}

/** A tag needs this many of its questions answered before it shows (task 20.9). */
export const TAG_PROGRESS_MIN_ANSWERED = 3;
export const TAG_PROGRESS_LIMIT = 10;

/**
 * Progress by tag (tasks 20.9 and 23.2): the `limit` tags (not automatic ones) you've
 * answered most questions in, each with at least `minAnswered` answered so the accuracy
 * means something. Most answered first, then by name.
 */
export function tagProgress(
  questions: Question[],
  latest: Map<string, Attempt>,
  limit = TAG_PROGRESS_LIMIT,
  minAnswered = TAG_PROGRESS_MIN_ANSWERED,
): TopicProgress[] {
  const tags = new Set<string>();
  for (const q of questions) {
    if (!latest.has(q.id)) continue;
    for (const tag of q.tags) if (!isAutoTag(tag) && !isHiddenTag(tag)) tags.add(tag);
  }
  return [...tags]
    .map((tag) => topicProgress(questions, latest, { tag, label: tagLabel(tag) }))
    .filter((t) => t.answered >= minAnswered)
    .sort((a, b) => b.answered - a.answered || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

/** Weakest first: lowest accuracy, then more answered, then by name. */
export function weakestFirst(tags: TopicProgress[]): TopicProgress[] {
  return [...tags].sort((a, b) => accuracy(a) - accuracy(b) || b.answered - a.answered || a.tag.localeCompare(b.tag));
}

/**
 * Summarises a user's attempts. Attempts at questions no longer in the bank are
 * kept in the recent history but ignored in the counts.
 */
export function summarizeProgress(questions: Question[], attempts: Attempt[], recentLimit = 20): ProgressSummary {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const latest = latestAttempts(attempts.filter((a) => byId.has(a.question_id)));

  const latestList = [...latest.values()];
  const revisit = latestList
    .filter((a) => !a.correct)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((a) => byId.get(a.question_id))
    .filter((q): q is Question => q !== undefined);

  const recent = [...attempts]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, recentLimit)
    .map((attempt) => ({ attempt, question: byId.get(attempt.question_id) }));

  return {
    answered: latest.size,
    correct: latestList.filter((a) => a.correct).length,
    tags: weakestFirst(tagProgress(questions, latest)),
    revisit,
    recent,
  };
}
