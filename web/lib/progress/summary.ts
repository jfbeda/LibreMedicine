import { isAutoTag, tagLabel } from "@/lib/questions/tags";
import { FEATURED_TAGS } from "@/lib/questions/topics";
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
  topics: TopicProgress[]; // featured specialties with at least one question, in FEATURED_TAGS order
  weakTopics: TopicProgress[]; // attempted topics, lowest accuracy first
  yourTags: TopicProgress[]; // other tags with enough answers, most answered first (20.9)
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

/** A tag needs this many of its questions answered before it shows in "Your tags" (task 20.9). */
export const TAG_PROGRESS_MIN_ANSWERED = 3;
export const TAG_PROGRESS_LIMIT = 10;

/**
 * "Your tags" (task 20.9): the tags, other than featured and automatic ones, that
 * the user has answered most questions in, with at least TAG_PROGRESS_MIN_ANSWERED
 * answered so the accuracy means something. Most answered first, then by name.
 */
export function tagProgress(
  questions: Question[],
  latest: Map<string, Attempt>,
  limit = TAG_PROGRESS_LIMIT,
  minAnswered = TAG_PROGRESS_MIN_ANSWERED,
): TopicProgress[] {
  const featured = new Set(FEATURED_TAGS.map((t) => t.tag));
  const tags = new Set<string>();
  for (const q of questions) {
    if (!latest.has(q.id)) continue;
    for (const tag of q.tags) if (!featured.has(tag) && !isAutoTag(tag)) tags.add(tag);
  }
  return [...tags]
    .map((tag) => topicProgress(questions, latest, { tag, label: tagLabel(tag) }))
    .filter((t) => t.answered >= minAnswered)
    .sort((a, b) => b.answered - a.answered || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

/**
 * Summarises a user's attempts. Attempts at questions no longer in the bank are
 * kept in the recent history but ignored in the counts.
 */
export function summarizeProgress(questions: Question[], attempts: Attempt[], recentLimit = 20): ProgressSummary {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const latest = latestAttempts(attempts.filter((a) => byId.has(a.question_id)));

  // Grouped by featured specialty (task 20.3): a stable, short list that's comparable over time,
  // unlike top tags, which change as the community tags questions.
  const topics = FEATURED_TAGS.map((t) => topicProgress(questions, latest, t)).filter((t) => t.total > 0);
  const weakTopics = topics
    .filter((t) => t.answered > 0)
    .sort((a, b) => accuracy(a) - accuracy(b) || b.answered - a.answered || a.label.localeCompare(b.label));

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
    topics,
    weakTopics,
    yourTags: tagProgress(questions, latest),
    revisit,
    recent,
  };
}
