import { latestAttempts, type Attempt } from "./summary";

/**
 * "Have I answered this before?" (25.3), from the signed-in person's own attempts
 * (attempts are private to each user). One query per page; these just look things up.
 */

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});

/** Ids of the questions answered at least once. */
export function answeredIds(attempts: Attempt[]): Set<string> {
  return new Set(attempts.map((a) => a.question_id));
}

/**
 * The note shown on a question page before answering, e.g. "You answered this before,
 * on 3 Dec 2026." It never says whether that answer was right, so it can't give the
 * answer away. Null if the question hasn't been answered.
 */
export function previousAttemptNote(attempts: Attempt[], questionId: string): string | null {
  const last = latestAttempts(attempts.filter((a) => a.question_id === questionId)).get(questionId);
  if (!last) return null;
  const when = new Date(last.created_at);
  if (Number.isNaN(when.getTime())) return "You've answered this before.";
  return `You answered this before, on ${dateFormat.format(when)}.`;
}
